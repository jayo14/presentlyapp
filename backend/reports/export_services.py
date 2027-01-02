import csv
import io
from xml.sax.saxutils import escape

from django.utils import timezone
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from openpyxl import Workbook
from openpyxl.utils import get_column_letter
from utils.sanitize import safe_row
from openpyxl.styles import Font, Border, Side, Alignment, PatternFill
from institutions.models import Course, Attendance, AttendanceSession, CourseEnrollment

PASS_MARK = 75


def _enrolled(course):
    return CourseEnrollment.objects.filter(
        course=course, is_active=True
    ).select_related('student').order_by('student__matric_number', 'student__full_name')


def _present_pairs(sessions):
    return set(
        Attendance.objects.filter(session__in=sessions, status='PRESENT').values_list('session_id', 'student_id')
    )


def generate_attendance_csv(course_id, date_from=None, date_to=None):
    course = Course.objects.get(id=course_id)
    sessions = AttendanceSession.objects.filter(course=course)
    if date_from:
        sessions = sessions.filter(start_time__date__gte=date_from)
    if date_to:
        sessions = sessions.filter(start_time__date__lte=date_to)
    
    sessions = sessions.order_by('start_time')
    enrollments = _enrolled(course)

    output = io.StringIO()
    writer = csv.writer(output)
    
    # Header
    header = ['Student Name', 'Matric Number']
    for session in sessions:
        header.append(session.start_time.strftime('%Y-%m-%d'))
    header.append('Total Present')
    header.append('Percentage')
    writer.writerow(safe_row(header))

    present_pairs = _present_pairs(sessions)
    for enrollment in enrollments:
        student = enrollment.student
        row = [student.full_name, student.matric_number]
        present_count = 0
        for session in sessions:
            is_present = (session.id, student.id) in present_pairs
            row.append('P' if is_present else 'A')
            if is_present:
                present_count += 1
        
        row.append(present_count)
        percentage = (present_count / len(sessions) * 100) if sessions else 0
        row.append(f"{percentage:.1f}%")
        writer.writerow(safe_row(row))
    
    return output.getvalue()

def generate_attendance_excel(course_id, date_from=None, date_to=None):
    course = Course.objects.get(id=course_id)
    sessions = AttendanceSession.objects.filter(course=course)
    if date_from:
        sessions = sessions.filter(start_time__date__gte=date_from)
    if date_to:
        sessions = sessions.filter(start_time__date__lte=date_to)
    
    sessions = sessions.order_by('start_time')
    enrollments = _enrolled(course)

    wb = Workbook()
    ws = wb.active
    ws.title = "Attendance Summary"
    
    # Title row
    ws.merge_cells('A1:E1')
    ws['A1'] = f"Attendance Register - {course.code}: {course.title}"
    ws['A1'].font = Font(bold=True, size=14)

    # Header Row
    headers = ['Student Name', 'Matric Number']
    for session in sessions:
        headers.append(session.start_time.strftime('%b %d'))
    headers.extend(['Total', '%'])
    
    ws.append(safe_row(headers))
    for cell in ws[2]:
        cell.font = Font(bold=True)
        cell.fill = PatternFill(start_color="F5C518", end_color="F5C518", fill_type="solid")
    
    # Data Rows
    present_pairs = _present_pairs(sessions)
    for enrollment in enrollments:
        student = enrollment.student
        present_count = 0
        row_data = [student.full_name, student.matric_number]
        
        for session in sessions:
            is_present = (session.id, student.id) in present_pairs
            row_data.append('P' if is_present else 'A')
            if is_present:
                present_count += 1
        
        row_data.append(present_count)
        percentage = (present_count / len(sessions)) if sessions else 0
        row_data.append(percentage)
        
        ws.append(safe_row(row_data))
        
        # Color coding for percentage
        percent_cell = ws.cell(row=ws.max_row, column=ws.max_column)
        percent_cell.number_format = '0.0%'
        if percentage < 0.75:
            percent_cell.font = Font(color="EF4444")
        else:
            percent_cell.font = Font(color="22C55E")

    ws.freeze_panes = 'C3'

    # Column widths
    for index in range(1, ws.max_column + 1):
        ws.column_dimensions[get_column_letter(index)].width = {1: 32, 2: 20}.get(index, 10)

    output = io.BytesIO()
    wb.save(output)
    return output.getvalue()

def generate_attendance_pdf(course_id, date_from=None, date_to=None):
    course = Course.objects.get(id=course_id)
    sessions = AttendanceSession.objects.filter(course=course)
    if date_from:
        sessions = sessions.filter(start_time__date__gte=date_from)
    if date_to:
        sessions = sessions.filter(start_time__date__lte=date_to)
    
    sessions = sessions.order_by('start_time')
    enrollments = _enrolled(course)

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=A4, leftMargin=42, rightMargin=42, topMargin=42, bottomMargin=48,
        title=f"{course.code} attendance register", author='Presently',
    )
    base = getSampleStyleSheet()['Normal']
    ink = colors.HexColor('#1B1811')
    text = ParagraphStyle('Text', parent=base, fontSize=10, leading=14, textColor=ink)
    strong = ParagraphStyle('Strong', parent=text, fontName='Helvetica-Bold')
    title = ParagraphStyle('Title', parent=strong, fontSize=18, leading=23)
    right = ParagraphStyle('Right', parent=text, alignment=2)
    strong_right = ParagraphStyle('StrongRight', parent=strong, alignment=2)

    def line(value, style=text):
        return Paragraph(escape(str(value)), style)

    session_count = len(sessions)
    period = f"{date_from or 'Start'} to {date_to or 'today'}" if date_from or date_to else 'All classes'
    elements = [
        line(f"{course.code} attendance register", title),
        line(course.title),
        Spacer(1, 10),
        line(f"Lecturer: {course.lecturer.full_name if course.lecturer else 'Not set'}"),
        line(f"Classes held: {session_count} ({period})"),
        line(f"Printed: {timezone.localdate().strftime('%d %B %Y')}"),
        line("Only classes marked present count. Late and unchecked sign-ins count as absent."),
        Spacer(1, 14),
    ]

    present_counts = {}
    for _, student_id in _present_pairs(sessions):
        present_counts[student_id] = present_counts.get(student_id, 0) + 1

    data = [[line('No.', strong), line('Matric number', strong), line('Name', strong), line('Present', strong_right), line('%', strong_right)]]
    below = []
    for number, enrollment in enumerate(enrollments, 1):
        student = enrollment.student
        count = present_counts.get(student.id, 0)
        percentage = count / session_count * 100 if session_count else 0
        if session_count and percentage < PASS_MARK:
            below.append(number)
        data.append([
            line(number), line(student.matric_number or 'Not set'), line(student.full_name),
            line(f'{count} of {session_count}', right),
            line(f'{percentage:.1f}%', strong_right if number in below[-1:] else right),
        ])

    table = Table(data, colWidths=[34, 120, 215, 76, 66], repeatRows=1)
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#F9C406')),
        ('LINEBELOW', (0, 0), (-1, -1), 0.5, colors.HexColor('#CFC8B6')),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        *[('BACKGROUND', (0, row), (-1, row), colors.HexColor('#FDE8E6')) for row in below],
    ]))
    elements += [
        table,
        Spacer(1, 12),
        line(f'Below {PASS_MARK}%: {len(below)} of {len(data) - 1} students, shaded with the percentage in bold.'),
        Spacer(1, 40),
        line('_' * 34),
        line('Lecturer signature and date'),
    ]

    def page_number(canvas_, document):
        canvas_.saveState()
        canvas_.setFont('Helvetica', 9)
        canvas_.drawString(42, 26, f'{course.code} attendance register')
        canvas_.drawRightString(A4[0] - 42, 26, f'Page {document.page}')
        canvas_.restoreState()

    doc.build(elements, onFirstPage=page_number, onLaterPages=page_number)
    return buffer.getvalue()
