"""Server-side PDF valuation report generation using ReportLab."""

from __future__ import annotations

import io
import json
from typing import Any
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


def _inr(amount: float) -> str:
    n = round(float(amount))
    s = str(abs(n))
    if len(s) > 3:
        last3 = s[-3:]
        rest = s[:-3]
        parts = []
        while len(rest) > 2:
            parts.insert(0, rest[-2:])
            rest = rest[:-2]
        if rest:
            parts.insert(0, rest)
        formatted = f"{','.join(parts)},{last3}"
    else:
        formatted = s
    return f"{'-' if n < 0 else ''}INR {formatted}"


def generate_prediction_pdf(record: dict[str, Any]) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        rightMargin=1.8 * cm,
        leftMargin=1.8 * cm,
        topMargin=1.6 * cm,
        bottomMargin=1.6 * cm,
        title=f"AutoWorth AI Valuation #{record['id']}",
    )
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("AWTitle", parent=styles["Heading1"], fontSize=20, textColor=colors.HexColor("#111827"), spaceAfter=4)
    sub_style = ParagraphStyle("AWSub", parent=styles["Normal"], fontSize=9.5, textColor=colors.HexColor("#4b5563"), spaceAfter=14)
    h2_style = ParagraphStyle("AWH2", parent=styles["Heading2"], fontSize=12, textColor=colors.HexColor("#111827"), spaceBefore=12, spaceAfter=6)
    body_style = ParagraphStyle("AWBody", parent=styles["Normal"], fontSize=9.5, leading=13, textColor=colors.HexColor("#1f2937"), spaceAfter=4)
    price_style = ParagraphStyle("AWPrice", parent=styles["Normal"], fontSize=22, leading=26, textColor=colors.HexColor("#8a661a"), spaceAfter=2)

    all_models = json.loads(record["all_models_json"])
    explanations = json.loads(record["explanation_json"])
    warnings = json.loads(record["warnings_json"])

    story = [
        Paragraph("AutoWorth AI — Used Car Valuation Report", title_style),
        Paragraph(
            f"Report #{escape(str(record['id']))}  |  Generated: {escape(str(record['created_at'])[:19])} UTC  |  Dataset: {escape(str(record['dataset_scope']).upper())}  |  SAM AI Technologies Internship Task 1",
            sub_style,
        ),
    ]

    # Price Banner Table
    banner_data = [
        [
            Paragraph(f"<b>{escape(record['brand'])} {escape(record['model'])} ({record['year']})</b>", h2_style),
            Paragraph(f"<b>{_inr(record['predicted_price'])}</b>", price_style),
        ],
        [
            Paragraph(f"Model: {escape(record['selected_model_label'])}", body_style),
            Paragraph(f"Estimated range: {_inr(record['lower_estimate'])} to {_inr(record['upper_estimate'])}", body_style),
        ],
    ]
    banner = Table(banner_data, colWidths=[9.5 * cm, 7.9 * cm])
    banner.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#f5f3ee")),
                ("BOX", (0, 0), (-1, -1), 1, colors.HexColor("#d4a853")),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 12),
                ("RIGHTPADDING", (0, 0), (-1, -1), 12),
                ("TOPPADDING", (0, 0), (-1, -1), 10),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
            ]
        )
    )
    story.append(banner)
    story.append(Spacer(1, 10))

    # Vehicle Specifications
    story.append(Paragraph("Vehicle Input Summary", h2_style))
    spec_rows = [
        ["Brand / Model", f"{record['brand']} {record['model']}", "Year / Age", f"{record['year']} ({record['vehicle_age']} yr)"],
        ["Kilometers Driven", f"{int(record['km_driven']):,} km", "Fuel / Transmission", f"{record['fuel_type']} / {record['transmission_type']}"],
        ["Seller Type", str(record["seller_type"]), "Seats", str(record.get("seats") or "—")],
        ["Engine / Max Power", f"{record.get('engine') or '—'} cc / {record.get('max_power') or '—'} bhp", "Mileage (ARAI)", f"{record.get('mileage') or '—'} kmpl"],
    ]
    if record.get("owner") or record.get("location"):
        spec_rows.append(["Ownership (v4)", str(record.get("owner") or "—"), "City / Drivetrain", f"{record.get('location') or '—'} / {record.get('drivetrain') or '—'}"])

    spec_table = Table(spec_rows, colWidths=[3.8 * cm, 4.9 * cm, 3.8 * cm, 4.9 * cm])
    spec_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#eef0f3")),
                ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#eef0f3")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("FONTSIZE", (0, 0), (-1, -1), 8.8),
                ("LEFTPADDING", (0, 0), (-1, -1), 7),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(spec_table)

    # All-Model Comparison
    story.append(Paragraph("Multi-Model Valuation Comparison (Same Test Split)", h2_style))
    m_rows = [["Algorithm", "Predicted Price", "Test R²", "Test MAE", "Test RMSE", "Status"]]
    for m in all_models:
        status = "Selected" if m["key"] == record["selected_model"] else ("Mandatory" if m.get("mandatory") else "Benchmark")
        m_rows.append(
            [
                m["name"],
                _inr(m["predicted_price"]),
                f"{m['r2']:.4f}",
                _inr(m["mae"]),
                _inr(m["rmse"]),
                status,
            ]
        )
    m_table = Table(m_rows, colWidths=[4.9 * cm, 3.1 * cm, 1.9 * cm, 2.7 * cm, 2.7 * cm, 2.1 * cm])
    m_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#181c24")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("ALIGN", (1, 1), (-2, -1), "RIGHT"),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    story.append(m_table)

    # Explanations
    story.append(Paragraph("Grounded Explanation & Evaluation Notes", h2_style))
    for bullet in explanations:
        story.append(Paragraph(f"• {escape(str(bullet))}", body_style))

    if warnings:
        story.append(Paragraph("Input Warnings", h2_style))
        for w in warnings:
            story.append(Paragraph(f"! {escape(str(w))}", body_style))

    story.append(Spacer(1, 10))
    story.append(
        Paragraph(
            "<b>Disclaimer:</b> AutoWorth AI produces data-driven valuations using historical Indian CarDekho public datasets for educational and internship evaluation purposes. Estimates do not account for physical condition, accident history, service records, insurance, or local RTO taxes.",
            ParagraphStyle("AWFoot", parent=styles["Normal"], fontSize=8, textColor=colors.HexColor("#6b7280"), leading=11),
        )
    )

    doc.build(story)
    return buf.getvalue()
