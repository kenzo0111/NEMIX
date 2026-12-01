<?php

namespace Tests\Feature\Compliance;

use App\Models\SystemSetting;
use App\Support\PrintLayoutConfig;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PrintPaperSizeSettingsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware();
    }

    public function test_print_layout_config_resolves_all_supported_paper_sizes_and_wide_form_guardrails(): void
    {
        $letter = PrintLayoutConfig::resolve('RIS', [
            'paper_size' => 'letter',
            'margin_preset' => 'compact',
            'compact_rows' => true,
        ]);

        $this->assertSame('letter', $letter['paper_size']);
        $this->assertSame('letter', $letter['dompdf_paper']);
        $this->assertSame('portrait', $letter['orientation']);
        $this->assertSame('5mm', $letter['margin_css']);
        $this->assertTrue($letter['compact_rows']);
        $this->assertFalse($letter['is_half_sheet']);
        $this->assertSame(4, PrintLayoutConfig::targetRows(20, $letter, 4));

        $folioLandscape = PrintLayoutConfig::resolve('RSMI', ['paper_size' => 'folio']);
        $this->assertSame('folio', $folioLandscape['paper_size']);
        $this->assertSame([0, 0, 612, 936], $folioLandscape['dompdf_paper']);
        $this->assertSame('landscape', $folioLandscape['orientation']);
        $this->assertSame('13in 8.5in', $folioLandscape['page_css_size']);

        // Wide landscape forms clamp A5 half-sheet to A4 for readability safety
        $clampedRsmi = PrintLayoutConfig::resolve('RSMI', ['paper_size' => 'a5']);
        $this->assertSame('a4', $clampedRsmi['paper_size']);
        $this->assertFalse($clampedRsmi['is_half_sheet']);

        // Compact portrait slips allow A5 half-sheet
        $halfSheetRis = PrintLayoutConfig::resolve('RIS', ['paper_size' => 'a5']);
        $this->assertSame('a5', $halfSheetRis['paper_size']);
        $this->assertTrue($halfSheetRis['is_half_sheet']);
        $this->assertSame(4, PrintLayoutConfig::targetRows(20, $halfSheetRis, 4));
    }

    public function test_system_settings_defaults_apply_to_print_layout_resolution(): void
    {
        SystemSetting::set('print.default_paper_size', 'folio');
        SystemSetting::set('print.default_margin_preset', 'compact');
        SystemSetting::set('print.compact_empty_rows', true);

        $resolved = PrintLayoutConfig::resolve('STOCK_CARD');
        $this->assertSame('folio', $resolved['paper_size']);
        $this->assertSame('5mm', $resolved['margin_css']);
        $this->assertTrue($resolved['compact_rows']);
    }

    public function test_compliance_pdf_export_accepts_all_paper_sizes_and_rejects_invalid_ones(): void
    {
        foreach (['a4', 'letter', 'folio', 'legal', 'a5'] as $paperSize) {
            $response = $this->postJson(route('compliance.reports.export_pdf'), [
                'type' => 'STOCK_CARD',
                'title' => "Stock Card {$paperSize}",
                'reference' => "SC-{$paperSize}",
                'paper_size' => $paperSize,
                'margin_preset' => 'compact',
                'compact_rows' => true,
            ]);

            $response->assertStatus(200);
            $response->assertHeader('content-type', 'application/pdf');
            $this->assertStringStartsWith('%PDF-', $response->getContent());
        }

        $invalid = $this->postJson(route('compliance.reports.export_pdf'), [
            'type' => 'STOCK_CARD',
            'paper_size' => 'tabloid_invalid',
        ]);

        $invalid->assertStatus(422);
        $invalid->assertJsonValidationErrors(['paper_size']);
    }
}
