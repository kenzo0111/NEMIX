<?php

namespace App\Support;

use App\Models\SystemSetting;

class PrintLayoutConfig
{
    public const PAPER_SIZES = [
        'a4' => [
            'label' => 'A4 (210 × 297 mm)',
            'css' => 'A4',
            'dompdf' => 'A4',
        ],
        'letter' => [
            'label' => 'Short / Letter (8.5 × 11 in)',
            'css' => 'letter',
            'dompdf' => 'letter',
        ],
        'folio' => [
            'label' => 'Long / Folio (8.5 × 13 in)',
            'css' => '8.5in 13in',
            'dompdf' => [0, 0, 612, 936],
        ],
        'legal' => [
            'label' => 'Legal (8.5 × 14 in)',
            'css' => 'legal',
            'dompdf' => 'legal',
        ],
        'a5' => [
            'label' => 'Half-Sheet / A5 (148 × 210 mm)',
            'css' => 'A5',
            'dompdf' => 'A5',
        ],
    ];

    public const MARGIN_PRESETS = [
        'standard' => '8mm',
        'compact' => '5mm',
    ];

    public const ORIENTATIONS = ['auto', 'portrait', 'landscape'];

    public const WIDE_FORMS = ['RSMI', 'RPCI', 'AUDIT'];

    /**
     * Reusable Laravel validation rules for print/PDF endpoints.
     */
    public static function validationRules(): array
    {
        return [
            'paper_size' => ['nullable', 'string', 'in:'.implode(',', array_keys(self::PAPER_SIZES))],
            'orientation' => ['nullable', 'string', 'in:'.implode(',', self::ORIENTATIONS)],
            'margin_preset' => ['nullable', 'string', 'in:'.implode(',', array_keys(self::MARGIN_PRESETS))],
            'compact_rows' => ['nullable', 'boolean'],
        ];
    }

    /**
     * Read admin-configured system defaults with safe fallbacks.
     */
    public static function systemDefaults(): array
    {
        $paperSize = 'a4';
        $marginPreset = 'standard';
        $compactRows = false;

        try {
            $rawPaper = strtolower(trim((string) SystemSetting::get('print.default_paper_size', 'a4')));
            if (array_key_exists($rawPaper, self::PAPER_SIZES)) {
                $paperSize = $rawPaper;
            }

            $rawMargin = strtolower(trim((string) SystemSetting::get('print.default_margin_preset', 'standard')));
            if (array_key_exists($rawMargin, self::MARGIN_PRESETS)) {
                $marginPreset = $rawMargin;
            }

            $compactRows = filter_var(
                SystemSetting::get('print.compact_empty_rows', false),
                FILTER_VALIDATE_BOOLEAN
            );
        } catch (\Throwable $e) {
            // Fall back safely if database/settings table is unavailable
        }

        return [
            'paper_size' => $paperSize,
            'margin_preset' => $marginPreset,
            'compact_rows' => $compactRows,
        ];
    }

    /**
     * Default orientation for a given form type.
     */
    public static function defaultOrientationFor(string $formType): string
    {
        $normalized = strtoupper(str_replace([' ', '-'], '_', trim($formType)));

        return in_array($normalized, self::WIDE_FORMS, true) ? 'landscape' : 'portrait';
    }

    /**
     * Resolve effective paper size, orientation, margins, and layout safety flags.
     */
    public static function resolve(string $formType, array $input = [], ?string $forcedDefaultOrientation = null): array
    {
        $normalizedType = strtoupper(str_replace([' ', '-'], '_', trim($formType)));
        $defaults = self::systemDefaults();

        $rawPaper = isset($input['paper_size']) && $input['paper_size'] !== ''
            ? strtolower(trim((string) $input['paper_size']))
            : $defaults['paper_size'];
        $paperSize = array_key_exists($rawPaper, self::PAPER_SIZES) ? $rawPaper : 'a4';

        // Compliance layout safety: wide multi-column forms (RSMI/RPCI) cannot safely fit on A5 half-sheet.
        $isWideForm = in_array($normalizedType, self::WIDE_FORMS, true);
        if ($isWideForm && $paperSize === 'a5') {
            $paperSize = 'a4';
        }

        $defaultOrientation = $forcedDefaultOrientation ?: self::defaultOrientationFor($normalizedType);
        $rawOrientation = isset($input['orientation']) && $input['orientation'] !== ''
            ? strtolower(trim((string) $input['orientation']))
            : 'auto';
        $orientation = in_array($rawOrientation, ['portrait', 'landscape'], true)
            ? $rawOrientation
            : $defaultOrientation;

        $rawMargin = isset($input['margin_preset']) && $input['margin_preset'] !== ''
            ? strtolower(trim((string) $input['margin_preset']))
            : $defaults['margin_preset'];
        $marginPreset = array_key_exists($rawMargin, self::MARGIN_PRESETS) ? $rawMargin : 'standard';

        $compactRows = array_key_exists('compact_rows', $input) && $input['compact_rows'] !== null && $input['compact_rows'] !== ''
            ? filter_var($input['compact_rows'], FILTER_VALIDATE_BOOLEAN)
            : $defaults['compact_rows'];

        $paperSpec = self::PAPER_SIZES[$paperSize];
        $marginCss = self::MARGIN_PRESETS[$marginPreset];
        $isHalfSheet = $paperSize === 'a5';

        // DomPDF handles portrait vs landscape rotation on custom point arrays automatically
        $dompdfPaper = $paperSpec['dompdf'];

        // CSS @page size syntax: custom dimensions need explicit width/height swap for landscape
        if ($paperSize === 'folio') {
            $pageCssSize = $orientation === 'landscape' ? '13in 8.5in' : '8.5in 13in';
        } else {
            $pageCssSize = $paperSpec['css'].' '.$orientation;
        }

        $classes = ["print-paper-{$paperSize}", "print-margin-{$marginPreset}", "print-orientation-{$orientation}"];
        if ($compactRows) {
            $classes[] = 'print-compact-rows';
        }
        if ($isHalfSheet) {
            $classes[] = 'print-half-sheet';
        }

        return [
            'paper_size' => $paperSize,
            'paper_label' => $paperSpec['label'],
            'dompdf_paper' => $dompdfPaper,
            'orientation' => $orientation,
            'margin_preset' => $marginPreset,
            'margin_css' => $marginCss,
            'page_css_size' => $pageCssSize,
            'compact_rows' => $compactRows,
            'is_half_sheet' => $isHalfSheet,
            'body_classes' => implode(' ', $classes),
        ];
    }

    /**
     * Compute padded row count for forms, trimming excess blank rows in compact/half-sheet modes.
     */
    public static function targetRows(int $defaultRows, ?array $printLayout = null, int $compactCap = 3): int
    {
        if (! $printLayout) {
            return $defaultRows;
        }

        if (! empty($printLayout['is_half_sheet'])) {
            return min($defaultRows, max(2, min($compactCap, 4)));
        }

        if (! empty($printLayout['compact_rows'])) {
            return min($defaultRows, $compactCap);
        }

        return $defaultRows;
    }
}
