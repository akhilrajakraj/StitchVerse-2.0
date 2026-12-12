import csv
from datetime import datetime, time

from django.http import HttpResponse
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from rest_framework.views import APIView

from apps.accounts.models import CustomUser, UserRole
from apps.accounts.permissions import IsAdminOrStaff
from apps.designs.models import Design
from apps.orders.models import StitchRequest, DesignOrder
from apps.payments.models import Payment
from apps.reviews.models import Review
from apps.tailors.models import TailorProfile


def _safe(v):
    """Neutralise spreadsheet formula injection (cells starting with = + - @)."""
    s = '' if v is None else str(v)
    return "'" + s if s[:1] in ('=', '+', '-', '@') else s


def _name(user, profile_attr):
    p = getattr(user, profile_attr, None) if user else None
    return p.full_name if p else (user.email if user else '')


def _range(qs, field, request):
    def parse(key, end):
        raw = request.query_params.get(key)
        if not raw:
            return None
        try:
            d = datetime.strptime(raw, '%Y-%m-%d').date()
        except ValueError:
            raise ValidationError({key: 'Use YYYY-MM-DD.'})
        return timezone.make_aware(datetime.combine(d, time.max if end else time.min))
    start, end = parse('date_from', False), parse('date_to', True)
    if start:
        qs = qs.filter(**{f'{field}__gte': start})
    if end:
        qs = qs.filter(**{f'{field}__lte': end})
    return qs


def customers(request):
    qs = _range(CustomUser.objects.filter(role=UserRole.CUSTOMER).select_related(
        'customer_profile', 'customer_profile__address'), 'date_joined', request)
    head = ['Name', 'Email', 'Phone', 'City', 'District', 'Status', 'Joined']
    rows = []
    for u in qs.order_by('-date_joined'):
        p = getattr(u, 'customer_profile', None)
        a = p.address if p else None
        rows.append([p.full_name if p else '', u.email, p.phone if p else '', a.city if a else '',
                     a.district if a else '', u.status, u.date_joined.date()])
    return head, rows


def tailors(request):
    qs = _range(TailorProfile.objects.select_related('user', 'address'), 'created_at', request)
    st = request.query_params.get('status')
    if st:
        qs = qs.filter(approval_status=st)
    head = ['Name', 'Email', 'Phone', 'City', 'Specialisation', 'Qualification', 'Status', 'Rating', 'Orders', 'Applied']
    return head, [[p.full_name, p.user.email, p.phone, p.address.city if p.address else '', p.specialisation,
                   p.qualification, p.approval_status, p.average_rating, p.total_orders, p.created_at.date()]
                  for p in qs.order_by('-created_at')]


def designs(request):
    qs = _range(Design.objects.select_related('tailor', 'tailor__tailor_profile', 'category'), 'created_at', request)
    head = ['Design', 'Category', 'Tailor', 'Price', 'Active', 'Uploaded']
    return head, [[d.name, d.category.name if d.category else '', _name(d.tailor, 'tailor_profile'),
                   d.price, 'yes' if d.is_active else 'no', d.created_at.date()] for d in qs.order_by('-created_at')]


def requests_(request):
    qs = _range(StitchRequest.objects.select_related(
        'customer', 'customer__customer_profile', 'tailor', 'tailor__tailor_profile', 'garment_type'),
        'submitted_at', request)
    st = request.query_params.get('status')
    if st:
        qs = qs.filter(status=st)
    head = ['Request', 'Garment', 'Customer', 'Tailor', 'Quoted price', 'Status', 'Needed by', 'Submitted']
    return head, [[r.name, r.garment_type.name, _name(r.customer, 'customer_profile'),
                   _name(r.tailor, 'tailor_profile') if r.tailor else 'General pool',
                   r.quoted_price or '', r.status, r.expected_date or '', r.submitted_at.date()]
                  for r in qs.order_by('-submitted_at')]


def design_orders(request):
    qs = _range(DesignOrder.objects.select_related(
        'customer', 'customer__customer_profile', 'design', 'design__tailor', 'design__tailor__tailor_profile'),
        'ordered_at', request)
    head = ['Design', 'Qty', 'Customer', 'Tailor', 'Total', 'Status', 'Ordered']
    return head, [[o.design.name, o.quantity, _name(o.customer, 'customer_profile'),
                   _name(o.design.tailor, 'tailor_profile'), o.total_amount, o.status, o.ordered_at.date()]
                  for o in qs.order_by('-ordered_at')]


def payments(request):
    qs = _range(Payment.objects.select_related(
        'payer', 'payer__customer_profile', 'stitch_request', 'design_order', 'design_order__design'),
        'created_at', request)
    head = ['Receipt', 'Customer', 'For', 'Mode', 'Amount', 'Status', 'Escrow', 'Date']
    return head, [[f'SV-{str(p.id).split("-")[0].upper()}', _name(p.payer, 'customer_profile'),
                   p.stitch_request.name if p.stitch_request else (p.design_order.design.name if p.design_order else ''),
                   p.payment_mode, p.amount, p.status, p.escrow_status, p.created_at.date()]
                  for p in qs.order_by('-created_at')]


def feedback(request):
    qs = _range(Review.objects.select_related(
        'reviewer', 'reviewer__customer_profile', 'tailor', 'tailor__tailor_profile'), 'created_at', request)
    head = ['Customer', 'Tailor', 'Rating', 'Comment', 'Visible', 'Date']
    return head, [[_name(r.reviewer, 'customer_profile'), _name(r.tailor, 'tailor_profile'), r.rating,
                   r.comment, 'yes' if r.is_visible else 'no', r.created_at.date()]
                  for r in qs.order_by('-created_at')]


REPORTS = {
    'customers': customers, 'tailors': tailors, 'designs': designs, 'requests': requests_,
    'design-orders': design_orders, 'payments': payments, 'feedback': feedback,
}


class AdminReportAPIView(APIView):
    """GET /admin/reports/<kind>/?date_from=YYYY-MM-DD&date_to=YYYY-MM-DD[&status=] → CSV download."""
    permission_classes = [IsAdminOrStaff]

    def get(self, request, kind):
        fn = REPORTS.get(kind)
        if not fn:
            raise ValidationError(f'Unknown report. Choose one of: {", ".join(REPORTS)}.')
        head, rows = fn(request)
        resp = HttpResponse(content_type='text/csv; charset=utf-8')
        resp['Content-Disposition'] = f'attachment; filename="stitchverse-{kind}-{timezone.localdate()}.csv"'
        resp.write('\ufeff')  # BOM so Excel opens UTF-8 (₹, names) correctly
        w = csv.writer(resp)
        w.writerow(head)
        for r in rows:
            w.writerow([_safe(c) for c in r])
        return resp
