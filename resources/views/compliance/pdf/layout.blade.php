@php
    $resolvedPrintLayout = $printLayout ?? \App\Support\PrintLayoutConfig::resolve('GENERIC');
    $pageCssSize = $resolvedPrintLayout['page_css_size'] ?? 'A4 portrait';
    $marginCss = $resolvedPrintLayout['margin_css'] ?? '8mm';
    $bodyClasses = $resolvedPrintLayout['body_classes'] ?? 'print-paper-a4 print-margin-standard';
@endphp
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
    <title>@yield('title', 'Official Compliance Report')</title>
    <style>
        @page {
            size: {{ $pageCssSize }};
            margin: {{ $marginCss }};
        }

        body {
            font-family: 'DejaVu Serif', 'Times New Roman', Times, serif;
            font-size: 8.5pt;
            color: #000000;
            background-color: #ffffff;
            margin: 0;
            padding: 0;
            line-height: 1.15;
        }

        .report-page {
            width: 100%;
            margin: 0;
            padding: 0;
            background: #ffffff;
            page-break-after: always;
        }

        .report-page:last-child {
            page-break-after: avoid;
        }

        /* Paper-conservation adjustments for Half-Sheet (A5) & Compact Margins */
        body.print-half-sheet {
            font-size: 7.2pt;
            line-height: 1.08;
        }

        body.print-half-sheet .ris-container,
        body.print-half-sheet .sc-container,
        body.print-half-sheet .mr-container,
        body.print-half-sheet .ics-container,
        body.print-half-sheet .par-container,
        body.print-half-sheet .iar-container,
        body.print-half-sheet .po-container {
            font-size: 7pt !important;
            line-height: 1.05 !important;
        }

        body.print-half-sheet table th,
        body.print-half-sheet table td {
            font-size: 6.5pt !important;
            padding: 0.35mm 0.7mm !important;
            line-height: 1.05 !important;
        }

        body.print-half-sheet .empty-row td {
            height: 2.8mm !important;
            min-height: 2.8mm !important;
            padding: 0 0.7mm !important;
        }

        body.print-half-sheet .sc-appendix,
        body.print-half-sheet .rsmi-appendix,
        body.print-half-sheet .rpci-appendix {
            font-size: 11pt !important;
        }

        body.print-half-sheet .sc-title,
        body.print-half-sheet .rsmi-title,
        body.print-half-sheet .rpci-title {
            font-size: 9.5pt !important;
        }

        body.print-margin-compact .empty-row td {
            height: 3.2mm !important;
            min-height: 3.2mm !important;
        }

        /* Typography & Utilities */
        .text-center { text-align: center !important; }
        .text-left { text-align: left !important; }
        .text-right { text-align: right !important; }
        .font-bold { font-weight: bold !important; }
        .font-normal { font-weight: normal !important; }
        .uppercase { text-transform: uppercase !important; }
        .italic { font-style: italic !important; }

        /* Official-form geometry belongs to each form, not this document shell. */
    </style>
    @yield('styles')
</head>
<body class="{{ $bodyClasses }}">
    @yield('content')
</body>
</html>
