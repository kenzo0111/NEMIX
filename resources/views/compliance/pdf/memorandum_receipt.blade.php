@extends('compliance.pdf.layout')

@section('title', 'Memorandum Receipt for Property')

@section('styles')
<style>
    .mr-container {
        font-family: 'Times-Roman', 'Times New Roman', Times, serif;
        font-size: 8.5pt;
        line-height: 1.15;
        color: #000000;
        background: #ffffff;
        width: 100%;
        margin: 0 auto;
    }

    .mr-header { margin-bottom: 1.5mm; width: 100%; }
    .mr-appendix { text-align: right; font-weight: bold; font-style: italic; font-size: 16pt; line-height: 1; }
    .mr-title-row { min-height: 8mm; padding: 1mm 0; line-height: 1.05; text-align: center; }
    .mr-title { margin: 0; font-size: 12pt; font-weight: bold; line-height: 1.05; text-align: center; }
    .mr-subtitle { margin-top: 0.5mm; font-size: 9pt; line-height: 1; text-align: center; }

    .mr-top-info {
        width: 100%;
        margin-bottom: 6px;
        border-collapse: collapse;
        table-layout: fixed;
    }

    .mr-top-info td {
        vertical-align: middle;
        font-size: 8.5pt;
        line-height: 1.1;
    }

    .mr-field-group { width: 100%; border-collapse: collapse; table-layout: fixed; }
    .mr-field-group td { padding: 1.5px 0; }
    .mr-field-group tr + tr td { padding-top: 3px; }
    .mr-field-label { width: 33%; font-weight: bold; white-space: nowrap; }
    .mr-field-value { width: 67%; border-bottom: 1px solid #000000; padding-left: 4px !important; font-size: 8pt !important; white-space: nowrap; }

    .purpose-statement {
        margin-bottom: 1.5mm;
        line-height: 1.2;
        text-align: justify;
        font-size: 8.5pt;
    }

    .main-table {
        width: 100%;
        border-collapse: collapse;
        border: 1.5px solid #000000;
        table-layout: fixed;
    }

    .main-table th,
    .main-table td {
        border: 1px solid #000000;
        padding: 0.6mm 1mm;
        font-size: 8pt;
        word-wrap: break-word;
        vertical-align: middle;
        line-height: 1.1;
    }

    .main-table th {
        text-align: center;
        font-weight: bold;
        background-color: #ffffff;
        padding: 0.8mm 1mm;
    }

    .empty-row td {
        height: 4mm !important;
        min-height: 4mm !important;
        padding: 0 1mm !important;
        line-height: 1 !important;
    }

    .signatures-table {
        width: 100%;
        border-collapse: collapse;
        border: 1.5px solid #000000;
        border-top: none;
        table-layout: fixed;
        page-break-inside: avoid;
    }

    .sig-cell {
        width: 50%;
        vertical-align: top;
        padding: 1.5mm 2.5mm;
        box-sizing: border-box;
    }

    .sig-header {
        font-weight: bold;
        margin-bottom: 4.5mm;
        font-size: 8.5pt;
        line-height: 1.1;
    }

</style>
@endsection

@section('content')
@php
    $mrData = $mr ?? $dataset ?? [];
    $appendixNumber = data_get($mrData, 'appendixNumber') ?? data_get($mrData, 'appendix_number') ?? 'Appendix 59-A';
    
    $entityName = data_get($mrData, 'entityName') ?? data_get($mrData, 'entity_name') ?? 'UNIVERSITY OF CAMARINES NORTE';
    $mrNo = data_get($mrData, 'mrNo') ?? data_get($mrData, 'mr_no') ?? data_get($dataset, 'reference') ?? '';
    
    $fundCluster = data_get($mrData, 'fundCluster') ?? data_get($mrData, 'fund_cluster') ?? '01 - Regular Agency Fund';
    if (!$fundCluster || $fundCluster === '01' || $fundCluster === 'General Fund' || $fundCluster === 'Regular Agency Fund') {
        $fundCluster = '01 - Regular Agency Fund';
    }

    $rawDate = data_get($mrData, 'date');
    $displayDate = '';
    if ($rawDate) {
        try {
            $displayDate = \Carbon\Carbon::parse($rawDate)->format('m/d/Y');
        } catch (\Throwable $e) {
            $displayDate = $rawDate;
        }
    }

    $issuedName = strtoupper((string)($issuedByName ?? data_get($mrData, 'issuedByName') ?? data_get($mrData, 'issued_by_name') ?? \App\Models\SystemSetting::get('signatories.mor_issued_by_name', '')));
    $issuedPos = $issuedByPosition ?? data_get($mrData, 'issuedByPosition') ?? data_get($mrData, 'issued_by_position') ?? \App\Models\SystemSetting::get('signatories.mor_issued_by_designation', 'SUPPLY OFFICER III / PROPERTY CUSTODIAN');
    $issuedDateDisplay = data_get($mrData, 'issuedByDate') ?? data_get($mrData, 'issued_by_date') ?? $displayDate;

    $receivedName = strtoupper((string)($receivedByName ?? data_get($mrData, 'receivedByName') ?? data_get($mrData, 'received_by_name') ?? ''));
    $receivedPos = $receivedByPosition ?? data_get($mrData, 'receivedByPosition') ?? data_get($mrData, 'received_by_position') ?? '';
    $receivedOff = $receivedByOffice ?? data_get($mrData, 'receivedByOffice') ?? data_get($mrData, 'received_by_office') ?? data_get($mrData, 'purpose') ?? 'Official Business';
    $receivedDateDisplay = data_get($mrData, 'receivedByDate') ?? data_get($mrData, 'received_by_date') ?? $displayDate;

    $itemsList = $items ?? data_get($mrData, 'items') ?? [];
    $targetRowCount = \App\Support\PrintLayoutConfig::targetRows(10, $printLayout ?? null, 3);
    $paddedItems = array_merge($itemsList, array_fill(0, max(0, $targetRowCount - count($itemsList)), []));

    $computedTotal = 0;
    foreach ($itemsList as $it) {
        $val = data_get($it, 'totalValue') ?? (data_get($it, 'quantity', 0) * (float)data_get($it, 'unitValue', 0));
        if (is_numeric($val)) {
            $computedTotal += (float)$val;
        }
    }
    $grandTotalVal = data_get($mrData, 'grandTotal') ?? $computedTotal;

    $getNameStyle = function($name, $defaultSize = '9pt') {
        if (!$name) return 'font-size: ' . $defaultSize . ';';
        $len = strlen(trim($name));
        if ($len > 35) return 'font-size: 7.5pt;';
        if ($len > 28) return 'font-size: 8pt;';
        return 'font-size: ' . $defaultSize . ';';
    };
@endphp

<div class="report-page mr-container">
    <div class="mr-header">
        <div class="mr-appendix">{{ $appendixNumber }}</div>
        <div class="mr-title-row">
            <h1 class="mr-title">MEMORANDUM RECEIPT FOR PROPERTY</h1>
        </div>
        <div class="mr-subtitle">(MEMORANDUM OF RECEIPT)</div>
    </div>

    {{-- Top Info Grid --}}
    <table class="mr-top-info">
        <colgroup>
            <col width="12%" style="width: 12%;">
            <col width="40%" style="width: 40%;">
            <col width="4%" style="width: 4%;">
            <col width="12%" style="width: 12%;">
            <col width="32%" style="width: 32%;">
        </colgroup>
        <tbody>
            <tr>
                <td width="12%" style="font-weight: bold; white-space: nowrap; padding: 1.5px 0;">Entity Name:</td>
                <td width="40%" style="border-bottom: 1px solid #000000; padding: 1.5px 4px; font-size: 8.5pt; line-height: 1.1;">{{ $entityName }}</td>
                <td width="4%">&nbsp;</td>
                <td width="12%" style="font-weight: bold; white-space: nowrap; padding: 1.5px 0;">MR No. :</td>
                <td width="32%" style="border-bottom: 1px solid #000000; padding: 1.5px 4px; font-size: 8.5pt; line-height: 1.1;">{{ $mrNo }}</td>
            </tr>
            <tr>
                <td width="12%" style="font-weight: bold; white-space: nowrap; padding: 3px 0 1.5px 0;">Fund Cluster:</td>
                <td width="40%" style="border-bottom: 1px solid #000000; padding: 3px 4px 1.5px 4px; font-size: 8.5pt; line-height: 1.1;">{{ $fundCluster }}</td>
                <td width="4%">&nbsp;</td>
                <td width="12%" style="font-weight: bold; white-space: nowrap; padding: 3px 0 1.5px 0;">Date :</td>
                <td width="32%" style="border-bottom: 1px solid #000000; padding: 3px 4px 1.5px 4px; font-size: 8.5pt; line-height: 1.1;">{{ $displayDate }}</td>
            </tr>
        </tbody>
    </table>

    {{-- Purpose Statement --}}
    <div class="purpose-statement">
        I hereby acknowledge to have received from <strong>{{ $issuedName }}</strong>, {{ $issuedPos }}, the following property for which I am responsible, subject to the provisions of law, and which will be used in <strong>{{ $receivedOff }}</strong>:
    </div>

    {{-- Main Items Table --}}
    <table class="main-table">
        <colgroup>
            <col width="6%" style="width: 6%;">  {{-- Qty --}}
            <col width="7%" style="width: 7%;">  {{-- Unit --}}
            <col width="36%" style="width: 36%;"> {{-- Description --}}
            <col width="21%" style="width: 21%;"> {{-- Property No --}}
            <col width="14%" style="width: 14%;"> {{-- Date Acquired --}}
            <col width="16%" style="width: 16%;"> {{-- Unit Value --}}
        </colgroup>
        <thead>
            <tr>
                <th width="6%">Qty.</th>
                <th width="7%">Unit</th>
                <th width="36%">Description / Item Name</th>
                <th width="21%">Property No. / Serial No.</th>
                <th width="14%">Date Acquired</th>
                <th width="16%">Unit Value / Cost</th>
            </tr>
        </thead>
        <tbody>
            @foreach($paddedItems as $item)
                @php
                    $isEmpty = empty($item);
                    $qty = data_get($item, 'quantity');
                    $rawItemDate = data_get($item, 'dateAcquired') ?? data_get($item, 'date_acquired');
                    $itemDateDisplay = '';
                    if ($rawItemDate) {
                        try {
                            $itemDateDisplay = \Carbon\Carbon::parse($rawItemDate)->format('m/d/Y');
                        } catch (\Throwable $e) {
                            $itemDateDisplay = $rawItemDate;
                        }
                    }
                    $uVal = data_get($item, 'unitValue') ?? data_get($item, 'unit_cost');
                @endphp
                @if($isEmpty)
                    <tr class="empty-row">
                        <td>&nbsp;</td>
                        <td>&nbsp;</td>
                        <td>&nbsp;</td>
                        <td>&nbsp;</td>
                        <td>&nbsp;</td>
                        <td>&nbsp;</td>
                    </tr>
                @else
                    <tr>
                        <td class="text-center">{{ $qty !== null && $qty !== '' ? $qty : '' }}</td>
                        <td class="text-center">{{ data_get($item, 'unit') ?? '' }}</td>
                        <td class="text-left">{!! nl2br(e(data_get($item, 'description') ?? data_get($item, 'item_name') ?? '')) !!}</td>
                        <td class="text-center">{{ data_get($item, 'propertyNo') ?? data_get($item, 'property_number') ?? data_get($item, 'supplier_stock_no') ?? data_get($item, 'stock_no') ?? '' }}</td>
                        <td class="text-center">{{ $itemDateDisplay }}</td>
                        <td class="text-right">
                            @if(is_numeric($uVal)){{ number_format((float)$uVal, 2) }}@else{{ $uVal ?? '' }}@endif
                        </td>
                    </tr>
                @endif
            @endforeach

            {{-- Grand Total Row --}}
            <tr>
                <td colspan="5" class="text-right font-bold" style="padding: 0.6mm 1.5mm;">Grand Total Value:</td>
                <td class="text-right font-bold" style="padding: 0.6mm 1.5mm;">
                    @if(is_numeric($grandTotalVal)){{ number_format((float)$grandTotalVal, 2) }}@else{{ $grandTotalVal }}@endif
                </td>
            </tr>
        </tbody>
    </table>

    {{-- Signatures Section --}}
    <table class="signatures-table">
        <tbody>
            <tr>
                {{-- Issued / Released by --}}
                <td class="sig-cell" style="border-right: 1px solid #000000;">
                    <div class="sig-header">Issued / Released by:</div>
                    <table style="width: 85%; margin: 0 auto 4px auto; border-collapse: collapse;">
                        <tbody>
                            <tr>
                                <td style="border: none; border-bottom: 1px solid #000000; padding: 0 2px 2px 2px; font-weight: bold; text-align: center; text-transform: uppercase; line-height: 1.15; {{ $getNameStyle($issuedName, '9pt') }}">
                                    {{ $issuedName }}
                                </td>
                            </tr>
                            <tr>
                                <td style="border: none; text-align: center; font-size: 7pt; padding-top: 2px; line-height: 1.1;">
                                    Signature over Printed Name of Supply and/or<br>Property Custodian
                                </td>
                            </tr>
                        </tbody>
                    </table>

                    <table style="width: 100%; margin-top: 4px; border-collapse: collapse; table-layout: fixed;">
                        <colgroup>
                            <col width="21%" style="width: 21%;">
                            <col width="79%" style="width: 79%;">
                        </colgroup>
                        <tbody>
                            <tr>
                                <td width="21%" style="border: none; font-weight: bold; font-size: 8pt; vertical-align: middle; padding: 1.5px 0;">Position:</td>
                                <td width="79%" style="border: none; border-bottom: 1px solid #000000; padding: 1.5px 4px; vertical-align: middle; font-size: 8pt; line-height: 1.1;">
                                    {{ $issuedPos }}
                                </td>
                            </tr>
                            <tr>
                                <td width="21%" style="border: none; font-weight: bold; font-size: 8pt; vertical-align: middle; padding: 3px 0 1.5px 0;">Date:</td>
                                <td width="79%" style="border: none; border-bottom: 1px solid #000000; padding: 3px 4px 1.5px 4px; vertical-align: middle; font-size: 8pt; line-height: 1.1;">
                                    {{ $issuedDateDisplay }}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </td>

                {{-- Received by --}}
                <td class="sig-cell">
                    <div class="sig-header">Received by:</div>
                    <table style="width: 85%; margin: 0 auto 4px auto; border-collapse: collapse;">
                        <tbody>
                            <tr>
                                <td style="border: none; border-bottom: 1px solid #000000; padding: 0 2px 2px 2px; font-weight: bold; text-align: center; text-transform: uppercase; line-height: 1.15; {{ $getNameStyle($receivedName, '9pt') }}">
                                    {{ $receivedName }}
                                </td>
                            </tr>
                            <tr>
                                <td style="border: none; text-align: center; font-size: 7pt; padding-top: 2px; line-height: 1.1;">
                                    Signature over Printed Name of End-User /<br>Accountable Officer
                                </td>
                            </tr>
                        </tbody>
                    </table>

                    <table style="width: 100%; margin-top: 4px; border-collapse: collapse; table-layout: fixed;">
                        <colgroup>
                            <col width="21%" style="width: 21%;">
                            <col width="79%" style="width: 79%;">
                        </colgroup>
                        <tbody>
                            <tr>
                                <td width="21%" style="border: none; font-weight: bold; font-size: 8pt; vertical-align: middle; padding: 1.5px 0;">Position:</td>
                                <td width="79%" style="border: none; border-bottom: 1px solid #000000; padding: 1.5px 4px; vertical-align: middle; font-size: 8pt; line-height: 1.1;">
                                    {{ $receivedPos }}
                                </td>
                            </tr>
                            <tr>
                                <td width="21%" style="border: none; font-weight: bold; font-size: 8pt; vertical-align: middle; padding: 3px 0 1.5px 0;">Office:</td>
                                <td width="79%" style="border: none; border-bottom: 1px solid #000000; padding: 3px 4px 1.5px 4px; vertical-align: middle; font-size: 8pt; line-height: 1.1; white-space: normal; overflow-wrap: break-word;">
                                    {{ $receivedOff }}
                                </td>
                            </tr>
                            <tr>
                                <td width="21%" style="border: none; font-weight: bold; font-size: 8pt; vertical-align: middle; padding: 3px 0 1.5px 0;">Date:</td>
                                <td width="79%" style="border: none; border-bottom: 1px solid #000000; padding: 3px 4px 1.5px 4px; vertical-align: middle; font-size: 8pt; line-height: 1.1;">
                                    {{ $receivedDateDisplay }}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </td>
            </tr>
        </tbody>
    </table>
</div>
@endsection
