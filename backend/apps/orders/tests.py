from rest_framework.test import APITestCase

from apps.accounts.models import CustomUser, UserRole, UserStatus
from apps.accounts.services import AccountService
from apps.notifications.models import Notification
from apps.orders.models import GarmentCategory, StitchRequest
from apps.tailors.models import TailorProfile, TailorApprovalStatus
from apps.tailors.services import TailorRegService

ADDR = {'line1': 'x', 'city': 'Kochi', 'district': 'Ernakulam', 'pincode': '682001'}
GOOD_CARD = {'card_number': '4242 4242 4242 4242', 'card_holder': 'A B', 'expiry': '12/39', 'cvv': '123'}


class BaseCase(APITestCase):

    def setUp(self):
        self.cat = GarmentCategory.objects.create(name='Shirt', department='Men', required_measurements=[])
        AccountService.register_customer('c@x.com', 'pass12345', 'Cust', '9999999999', ADDR)
        self.customer = CustomUser.objects.get(email='c@x.com')
        TailorRegService.register_tailor('t@x.com', 'pass12345', 'Tail', '9999999999', ADDR, 'All', 'diploma', '')
        self.tp = TailorProfile.objects.get(user__email='t@x.com')
        self.tailor = self.tp.user
        self.admin = CustomUser.objects.create_superuser('a@x.com', 'pass12345')

    def login(self, email):
        r = self.client.post('/api/v1/accounts/login/', {'email': email, 'password': 'pass12345'})
        return r

    def auth(self, user):
        user.refresh_from_db()
        self.client.force_authenticate(user)

    def make_request(self, tailor=None):
        return StitchRequest.objects.create(
            customer=self.customer, tailor=tailor, name='Shirt', garment_type=self.cat, fabric='cotton')

    def approve_tailor(self):
        self.auth(self.admin)
        r = self.client.post(f'/api/v1/admin/tailors/{self.tp.id}/action/', {'action': 'approve'}, format='json')
        self.assertEqual(r.status_code, 200, r.content)
        self.client.force_authenticate(None)


class WorkflowTests(BaseCase):

    def test_customer_can_login_tailor_blocked_until_approved(self):
        self.assertEqual(self.login('c@x.com').status_code, 200)
        self.assertEqual(self.login('t@x.com').status_code, 400)
        self.approve_tailor()
        self.assertEqual(self.login('t@x.com').status_code, 200)

    def test_full_lifecycle_card(self):
        self.approve_tailor()
        sr = self.make_request(tailor=self.tailor)
        self.auth(self.tailor)
        base = f'/api/v1/orders/tailor/requests/{sr.id}'
        self.assertEqual(self.client.post(base + '/accept/', {'price': '-5'}, format='json').status_code, 400)
        self.assertEqual(self.client.post(base + '/accept/', {'price': '1500'}, format='json').status_code, 200)

        # cannot ship before payment
        self.assertEqual(self.client.post(base + '/status/', {'status': 'shipped'}, format='json').status_code, 400)

        self.auth(self.customer)
        bad = dict(GOOD_CARD, card_number='1234 5678 9012 3456')
        r = self.client.post('/api/v1/payments/pay/', {'stitch_request': str(sr.id), 'mode': 'card', **bad}, format='json')
        self.assertEqual(r.status_code, 400)
        r = self.client.post('/api/v1/payments/pay/', {'stitch_request': str(sr.id), 'mode': 'card', **GOOD_CARD}, format='json')
        self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual(r.data['payment']['card_last4'], '4242')
        self.assertNotIn('cvv', str(r.data))
        # double payment blocked
        r = self.client.post('/api/v1/payments/pay/', {'stitch_request': str(sr.id), 'mode': 'card', **GOOD_CARD}, format='json')
        self.assertEqual(r.status_code, 400)

        self.auth(self.tailor)
        self.assertEqual(self.client.post(base + '/status/', {'status': 'shipped'}, format='json').status_code, 200)
        self.auth(self.customer)
        self.assertEqual(self.client.post(f'/api/v1/orders/stitchreq/{sr.id}/confirm-delivery/').status_code, 200)

        sr.refresh_from_db()
        self.assertEqual(sr.status, 'delivered')
        self.assertEqual(sr.payments.get().escrow_status, 'released')
        self.assertEqual(sr.status_logs.count(), 4)
        self.assertTrue(Notification.objects.filter(recipient=self.customer).exists())

    def test_general_pool_claim_and_cod(self):
        self.approve_tailor()
        sr = self.make_request()
        self.auth(self.tailor)
        r = self.client.get('/api/v1/orders/tailor/requests/?scope=general')
        self.assertEqual(len(r.data['stitch_requests']), 1)
        self.assertEqual(self.client.post(f'/api/v1/orders/tailor/requests/{sr.id}/accept/', {'price': 900}, format='json').status_code, 200)
        sr.refresh_from_db()
        self.assertEqual(sr.tailor, self.tailor)

        self.auth(self.customer)
        r = self.client.post('/api/v1/payments/pay/', {'stitch_request': str(sr.id), 'mode': 'cod'}, format='json')
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.data['payment']['status'], 'pending')
        self.auth(self.tailor)
        self.client.post(f'/api/v1/orders/tailor/requests/{sr.id}/status/', {'status': 'stitching'}, format='json')
        self.client.post(f'/api/v1/orders/tailor/requests/{sr.id}/status/', {'status': 'shipped'}, format='json')
        self.auth(self.customer)
        self.client.post(f'/api/v1/orders/stitchreq/{sr.id}/confirm-delivery/')
        p = sr.payments.get()
        self.assertEqual((p.status, p.escrow_status), ('paid', 'released'))

    def test_reject_and_cancel_and_isolation(self):
        self.approve_tailor()
        sr = self.make_request(tailor=self.tailor)
        self.auth(self.tailor)
        self.assertEqual(self.client.post(f'/api/v1/orders/tailor/requests/{sr.id}/reject/', {}, format='json').status_code, 400)
        self.assertEqual(self.client.post(f'/api/v1/orders/tailor/requests/{sr.id}/reject/', {'reason': 'busy'}, format='json').status_code, 200)

        sr2 = self.make_request(tailor=self.tailor)
        # another tailor cannot see/act on it
        TailorRegService.register_tailor('t2@x.com', 'pass12345', 'T2', '9999999999', ADDR, 'All', 'diploma', '')
        t2 = TailorProfile.objects.get(user__email='t2@x.com')
        self.auth(self.admin)
        self.client.post(f'/api/v1/admin/tailors/{t2.id}/action/', {'action': 'approve'}, format='json')
        self.auth(t2.user)
        self.assertEqual(self.client.get(f'/api/v1/orders/tailor/requests/{sr2.id}/').status_code, 404)
        self.assertEqual(self.client.post(f'/api/v1/orders/tailor/requests/{sr2.id}/accept/', {'price': 5}, format='json').status_code, 404)
        # customer cannot use tailor endpoints; customer can cancel
        self.auth(self.customer)
        self.assertEqual(self.client.get('/api/v1/orders/tailor/requests/').status_code, 403)
        self.assertEqual(self.client.post(f'/api/v1/orders/stitchreq/{sr2.id}/cancel/').status_code, 200)

    def test_admin_permissions_and_removal(self):
        self.auth(self.customer)
        self.assertEqual(self.client.get('/api/v1/admin/stats/').status_code, 403)
        self.approve_tailor()
        self.auth(self.admin)
        self.assertEqual(self.client.get('/api/v1/admin/stats/').status_code, 200)
        r = self.client.post(f'/api/v1/admin/tailors/{self.tp.id}/action/', {'action': 'remove'}, format='json')
        self.assertEqual(r.status_code, 400)  # reason required
        r = self.client.post(f'/api/v1/admin/tailors/{self.tp.id}/action/', {'action': 'remove', 'reason': 'spam'}, format='json')
        self.assertEqual(r.status_code, 200)
        self.client.force_authenticate(None)
        self.assertEqual(self.login('t@x.com').status_code, 400)
        self.auth(self.admin)
        r = self.client.post(f'/api/v1/admin/customers/{self.customer.id}/action/', {'action': 'remove', 'reason': 'abuse'}, format='json')
        self.assertEqual(r.status_code, 200)
        self.client.force_authenticate(None)
        self.assertEqual(self.login('c@x.com').status_code, 400)


class ShopTests(BaseCase):
    """Reuses the same fixtures; ready-made design purchase flow."""

    def make_design(self, price='500'):
        from apps.designs.models import Design
        return Design.objects.create(tailor=self.tailor, name='Kurta', description='nice kurta long',
                                     price=price)

    def test_browse_cart_checkout_pay_ship_deliver(self):
        self.approve_tailor()
        d = self.make_design()
        self.auth(self.customer)
        r = self.client.get('/api/v1/designs/browse/?q=kurt')
        self.assertEqual(len(r.data['designs']), 1)
        self.assertEqual(self.client.post('/api/v1/orders/wishlist/', {'design': str(d.id)}, format='json').status_code, 201)
        self.assertTrue(self.client.get('/api/v1/designs/browse/').data['designs'][0]['in_wishlist'])
        self.assertEqual(self.client.post('/api/v1/orders/cart/', {'design': str(d.id), 'quantity': 2}, format='json').status_code, 201)
        r = self.client.post('/api/v1/orders/cart/', {'design': str(d.id), 'quantity': 1}, format='json')
        self.assertEqual(r.data['count'], 3)
        self.assertEqual(self.client.patch(f'/api/v1/orders/cart/{d.id}/', {'quantity': 99}, format='json').status_code, 400)
        r = self.client.patch(f'/api/v1/orders/cart/{d.id}/', {'quantity': 2}, format='json')
        self.assertEqual(float(r.data['total']), 1000.0)

        r = self.client.post('/api/v1/orders/cart/checkout/')
        self.assertEqual(r.status_code, 201, r.content)
        oid = r.data['orders'][0]['id']
        self.assertEqual(float(r.data['orders'][0]['total_amount']), 1000.0)
        self.assertEqual(self.client.get('/api/v1/orders/cart/').data['count'], 0)
        self.assertEqual(self.client.post('/api/v1/orders/cart/checkout/').status_code, 400)

        # tailor can't ship before payment, and can't see customer phone yet
        self.auth(self.tailor)
        self.assertEqual(self.client.post(f'/api/v1/orders/tailor/design-orders/{oid}/ship/').status_code, 400)
        self.assertEqual(self.client.get('/api/v1/orders/tailor/design-orders/').data['orders'][0]['customer_phone'], '')

        self.auth(self.customer)
        r = self.client.post('/api/v1/payments/pay/', {'design_order': oid, 'mode': 'card', **GOOD_CARD}, format='json')
        self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual(r.data['payment']['order_kind'], 'design_order')
        r = self.client.post('/api/v1/payments/pay/', {'design_order': oid, 'mode': 'card', **GOOD_CARD}, format='json')
        self.assertEqual(r.status_code, 400)
        self.assertEqual(self.client.post(f'/api/v1/orders/design-orders/{oid}/cancel/').status_code, 400)

        self.auth(self.tailor)
        self.assertEqual(self.client.post(f'/api/v1/orders/tailor/design-orders/{oid}/ship/').status_code, 200)
        self.assertEqual(self.client.get('/api/v1/payments/earnings/').data['summary']['in_escrow'], 1000)
        self.auth(self.customer)
        self.assertEqual(self.client.post(f'/api/v1/orders/design-orders/{oid}/confirm-delivery/').status_code, 200)
        self.auth(self.tailor)
        self.assertEqual(self.client.get('/api/v1/payments/earnings/').data['summary']['released'], 1000)
        self.auth(self.admin)
        self.assertEqual(len(self.client.get('/api/v1/orders/admin/design-orders/').data['orders']), 1)
        self.assertEqual(len(self.client.get('/api/v1/admin/payments/').data['payments']), 1)

    def test_unavailable_and_cancel(self):
        self.approve_tailor()
        d = self.make_design()
        self.auth(self.customer)
        self.client.post('/api/v1/orders/cart/', {'design': str(d.id)}, format='json')
        d.is_active = False
        d.save()
        self.assertEqual(self.client.post('/api/v1/orders/cart/checkout/').status_code, 400)
        d.is_active = True
        d.save()
        oid = self.client.post('/api/v1/orders/cart/checkout/').data['orders'][0]['id']
        self.assertEqual(self.client.post(f'/api/v1/orders/design-orders/{oid}/cancel/').status_code, 200)
        self.assertEqual(self.client.post('/api/v1/orders/cart/', {'design': 'nope'}, format='json').status_code, 404)
        # tailors cannot use customer shop endpoints
        self.auth(self.tailor)
        self.assertEqual(self.client.get('/api/v1/orders/cart/').status_code, 403)
        self.assertEqual(self.client.get('/api/v1/designs/browse/').status_code, 403)


class ReviewTests(BaseCase):

    def deliver_stitch(self, approve=True):
        if approve:
            self.approve_tailor()
        sr = self.make_request(tailor=self.tailor)
        self.auth(self.tailor)
        self.client.post(f'/api/v1/orders/tailor/requests/{sr.id}/accept/', {'price': 800}, format='json')
        self.auth(self.customer)
        self.client.post('/api/v1/payments/pay/', {'stitch_request': str(sr.id), 'mode': 'card', **GOOD_CARD}, format='json')
        self.auth(self.tailor)
        self.client.post(f'/api/v1/orders/tailor/requests/{sr.id}/status/', {'status': 'shipped'}, format='json')
        self.auth(self.customer)
        self.client.post(f'/api/v1/orders/stitchreq/{sr.id}/confirm-delivery/')
        return sr

    def test_review_flow_and_rating(self):
        self.approve_tailor()
        sr = self.make_request(tailor=self.tailor)
        self.auth(self.customer)
        # cannot review before delivery
        r = self.client.post('/api/v1/reviews/create/', {'stitch_request': str(sr.id), 'rating': 5, 'comment': 'great work'}, format='json')
        self.assertEqual(r.status_code, 400)
        sr.delete()

        sr = self.deliver_stitch(approve=False)
        self.assertFalse(self.client.get(f'/api/v1/orders/stitchreq/{sr.id}/').data['stitch_request']['has_review'])
        for bad in ({'rating': 6, 'comment': 'great work'}, {'rating': 4, 'comment': 'x'}):
            r = self.client.post('/api/v1/reviews/create/', {'stitch_request': str(sr.id), **bad}, format='json')
            self.assertEqual(r.status_code, 400)
        r = self.client.post('/api/v1/reviews/create/', {'stitch_request': str(sr.id), 'rating': 4, 'comment': 'great work'}, format='json')
        self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual(self.client.post('/api/v1/reviews/create/', {'stitch_request': str(sr.id), 'rating': 4, 'comment': 'again again'}, format='json').status_code, 400)
        self.assertTrue(self.client.get(f'/api/v1/orders/stitchreq/{sr.id}/').data['stitch_request']['has_review'])
        self.tp.refresh_from_db()
        self.assertEqual(float(self.tp.average_rating), 4.0)

        # public + tailor views
        r = self.client.get(f'/api/v1/reviews/tailor/{self.tailor.id}/')
        self.assertEqual(r.data['summary']['count'], 1)
        self.auth(self.tailor)
        self.assertEqual(len(self.client.get('/api/v1/reviews/tailor/me/').data['reviews']), 1)
        n = self.client.get('/api/v1/notifications/').data
        self.assertGreater(n['unread_count'], 0)
        self.client.post('/api/v1/notifications/read/', {}, format='json')
        self.assertEqual(self.client.get('/api/v1/notifications/').data['unread_count'], 0)

        # admin hides it -> rating resets
        self.auth(self.admin)
        rid = self.client.get('/api/v1/reviews/admin/').data['reviews'][0]['id']
        self.assertEqual(self.client.post(f'/api/v1/reviews/admin/{rid}/visibility/', {'visible': False}, format='json').status_code, 200)
        self.tp.refresh_from_db()
        self.assertEqual(float(self.tp.average_rating), 0.0)
        # customers cannot moderate
        self.auth(self.customer)
        self.assertEqual(self.client.get('/api/v1/reviews/admin/').status_code, 403)

    def test_registration_notifications(self):
        from apps.notifications.models import Notification
        self.assertTrue(Notification.objects.filter(recipient=self.customer, title__startswith='Welcome').exists())
        TailorRegService.register_tailor('t3@x.com', 'pass12345', 'T3', '9999999999', ADDR, 'All', 'diploma', '')
        self.assertTrue(Notification.objects.filter(recipient=self.admin, title='New tailor application').exists())
        self.approve_tailor()
        from django.core import mail
        self.assertTrue(any('approved' in m.subject.lower() for m in mail.outbox))


class Phase6Tests(BaseCase):

    def test_contact_form(self):
        from django.core import mail
        from apps.support.models import ContactMessage
        self.client.force_authenticate(None)
        bad = self.client.post('/api/v1/support/contact/', {'name': 'A', 'email': 'nope', 'subject': 's', 'message': 'short'}, format='json')
        self.assertEqual(bad.status_code, 400)
        ok = self.client.post('/api/v1/support/contact/', {'name': 'Ann', 'email': 'ann@x.com', 'subject': 'Hello', 'message': 'I have a question about orders.'}, format='json')
        self.assertEqual(ok.status_code, 201, ok.content)
        self.assertEqual(ContactMessage.objects.count(), 1)
        self.assertTrue(any(m.to == ['ann@x.com'] for m in mail.outbox))
        self.auth(self.admin)
        self.assertEqual(len(self.client.get('/api/v1/support/admin/contact/').data['messages']), 1)
        self.auth(self.customer)
        self.assertEqual(self.client.get('/api/v1/support/admin/contact/').status_code, 403)

    def test_password_reset(self):
        import re
        from django.core import mail
        self.client.force_authenticate(None)
        mail.outbox.clear()
        # unknown email gives the same answer and sends nothing
        r = self.client.post('/api/v1/accounts/forgot-password/', {'email': 'ghost@x.com'}, format='json')
        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(mail.outbox), 0)
        self.client.post('/api/v1/accounts/forgot-password/', {'email': 'C@x.com'}, format='json')
        body = [m for m in mail.outbox if m.to == ['c@x.com']][-1].body
        token = re.search(r'token=([\w-]+)', body).group(1)
        self.assertEqual(self.client.post('/api/v1/accounts/reset-password/', {'email': 'c@x.com', 'token': 'bad', 'password': 'newpass123'}, format='json').status_code, 400)
        self.assertEqual(self.client.post('/api/v1/accounts/reset-password/', {'email': 'c@x.com', 'token': token, 'password': 'short'}, format='json').status_code, 400)
        self.assertEqual(self.client.post('/api/v1/accounts/reset-password/', {'email': 'c@x.com', 'token': token, 'password': 'newpass123'}, format='json').status_code, 200)
        # token is single-use, old password dead, new works
        self.assertEqual(self.client.post('/api/v1/accounts/reset-password/', {'email': 'c@x.com', 'token': token, 'password': 'another123'}, format='json').status_code, 400)
        self.assertEqual(self.client.post('/api/v1/accounts/login/', {'email': 'c@x.com', 'password': 'pass12345'}).status_code, 401)
        self.assertEqual(self.client.post('/api/v1/accounts/login/', {'email': 'c@x.com', 'password': 'newpass123'}).status_code, 200)

    def test_reports_and_tailor_detail(self):
        self.approve_tailor()
        self.make_request(tailor=self.tailor)
        self.auth(self.admin)
        for kind in ('customers', 'tailors', 'designs', 'requests', 'design-orders', 'payments', 'feedback'):
            r = self.client.get(f'/api/v1/admin/reports/{kind}/')
            self.assertEqual(r.status_code, 200, kind)
            self.assertIn('text/csv', r['Content-Type'])
        csv_text = self.client.get('/api/v1/admin/reports/requests/').content.decode('utf-8-sig')
        self.assertIn('Shirt', csv_text)
        self.assertEqual(self.client.get('/api/v1/admin/reports/nope/').status_code, 400)
        self.assertEqual(self.client.get('/api/v1/admin/reports/requests/?date_from=bad').status_code, 400)
        self.assertNotIn('Shirt', self.client.get('/api/v1/admin/reports/requests/?date_from=2000-01-01&date_to=2000-01-02').content.decode('utf-8-sig'))
        self.auth(self.customer)
        self.assertEqual(self.client.get('/api/v1/admin/reports/customers/').status_code, 403)
        self.assertEqual(self.client.get(f'/api/v1/tailors/detail/{self.tailor.id}/').status_code, 200)
        self.assertEqual(self.client.get('/api/v1/tailors/detail/00000000-0000-0000-0000-000000000000/').status_code, 404)

    def test_csv_formula_injection_is_neutralised(self):
        from apps.staff.reports import _safe
        self.assertEqual(_safe('=HYPERLINK("x")'), "'=HYPERLINK(\"x\")")
        self.assertEqual(_safe('normal'), 'normal')


class CreateRequestRegression(BaseCase):
    def test_create_without_optional_fields(self):
        self.auth(self.customer)
        r = self.client.post('/api/v1/orders/stitchreq/',
                             {'name': 'Plain shirt', 'garment_type': str(self.cat.id), 'fabric': 'cotton'},
                             format='multipart')
        self.assertEqual(r.status_code, 201, r.content)


class CustomizationRequestTests(BaseCase):
    def test_priority_and_default_measurement(self):
        from apps.accounts.models import Measurement
        Measurement.objects.create(customer=self.customer, label='m', chest_cm=90)
        self.auth(self.customer)
        r = self.client.post('/api/v1/orders/stitchreq/',
                             {'name': 'Kurta (customization)', 'garment_type': str(self.cat.id), 'fabric': 'As per design',
                              'priority': 'expedited', 'expected_date': '2030-01-01'}, format='multipart')
        self.assertEqual(r.status_code, 201, r.content)
        from apps.orders.models import StitchRequest
        sr = StitchRequest.objects.get(id=r.data['stitch_request_id'])
        self.assertEqual(sr.priority, 'expedited')
        self.assertIsNotNone(sr.measurement)


class MessagingAndAvailabilityTests(BaseCase):
    def test_tailor_and_admin_can_message_and_stranger_cannot(self):
        from django.core import mail
        self.auth(self.customer)
        r = self.client.post('/api/v1/orders/stitchreq/',
                             {'name': 'Shirt', 'garment_type': str(self.cat.id), 'fabric': 'cotton',
                              'tailor': str(self.tailor.id)}, format='multipart')
        rid = r.data['stitch_request_id']
        url = f'/api/v1/orders/requests/{rid}/message/'
        mail.outbox.clear()
        self.auth(self.tailor)
        self.assertEqual(self.client.post(url, {'subject': 'Hi', 'message': 'Need a fabric swatch?'}).status_code, 200)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(self.client.post(url, {'subject': '', 'message': 'x'}).status_code, 400)
        self.auth(self.customer)
        self.assertEqual(self.client.post(url, {'subject': 'a', 'message': 'b'}).status_code, 403)

    def test_availability(self):
        self.client.credentials()
        r = self.client.get('/api/v1/accounts/availability/', {'email': self.customer.email.upper()})
        self.assertTrue(r.data['email_taken'])
        r = self.client.get('/api/v1/accounts/availability/', {'email': 'nobody@nowhere.test', 'phone': '0000000000'})
        self.assertFalse(r.data['email_taken'])
        self.assertFalse(r.data['phone_taken'])


class MergedRoutesSmoke(BaseCase):
    def test_support_ticket_and_analytics_routes_respond(self):
        self.auth(self.customer)
        self.assertEqual(self.client.get('/api/v1/support/tickets/').status_code, 200)
        self.auth(self.tailor)
        self.assertIn(self.client.get('/api/v1/analytics/tailor/').status_code, (200, 403))
        self.assertEqual(self.client.get('/api/v1/support/contact/').status_code, 405)


class ShippingAndCancelTests(BaseCase):
    def test_ship_with_tracking_and_admin_cancel_refunds(self):
        self.approve_tailor()
        from apps.orders.models import StitchRequest
        from apps.payments.models import Payment
        self.auth(self.customer)
        r = self.client.post('/api/v1/orders/stitchreq/',
                             {'name': 'Shirt', 'garment_type': str(self.cat.id), 'fabric': 'cotton',
                              'tailor': str(self.tailor.id)}, format='multipart')
        rid = r.data['stitch_request_id']
        self.auth(self.tailor)
        self.assertEqual(self.client.post(f'/api/v1/orders/tailor/requests/{rid}/accept/', {'price': 900}).status_code, 200)
        self.auth(self.customer)
        pay = self.client.post('/api/v1/payments/pay/', {'stitch_request': str(rid), 'mode': 'card', **GOOD_CARD}, format='json')
        self.assertEqual(pay.status_code, 201, pay.content)
        self.auth(self.tailor)
        s = self.client.post(f'/api/v1/orders/tailor/requests/{rid}/status/',
                             {'status': 'shipped', 'shipping_provider': 'Delhivery', 'tracking_number': 'TRK123'})
        self.assertEqual(s.status_code, 200, s.content)
        sr = StitchRequest.objects.get(id=rid)
        self.assertEqual(sr.tracking_number, 'TRK123')
        # admin cancels a *different* paid request -> refund
        self.auth(self.admin)
        self.assertEqual(self.client.post(f'/api/v1/orders/admin/requests/{rid}/cancel/', {'reason': ''}).status_code, 400)
        ok = self.client.post(f'/api/v1/orders/admin/requests/{rid}/cancel/', {'reason': 'Fraud check'})
        self.assertEqual(ok.status_code, 200, ok.content)
        p = Payment.objects.get(stitch_request_id=rid)
        self.assertEqual(p.status, 'refunded')


class AdminDetailTests(BaseCase):
    def test_admin_detail_endpoints(self):
        self.approve_tailor()
        self.auth(self.admin)
        r = self.client.get(f'/api/v1/admin/tailors/{self.tp.id}/')
        self.assertEqual(r.status_code, 200, r.content)
        self.assertIn('stitch_requests', r.data)
        r = self.client.get(f'/api/v1/admin/customers/{self.customer.id}/')
        self.assertEqual(r.status_code, 200, r.content)
        self.assertIn('measurements', r.data)
        self.auth(self.customer)
        self.assertEqual(self.client.get(f'/api/v1/admin/customers/{self.customer.id}/').status_code, 403)


class DesignEditTests(BaseCase):
    def test_tailor_can_edit_own_design_only(self):
        from apps.designs.models import Design, DesignCategory
        self.approve_tailor()
        cat = DesignCategory.objects.create(name='Kurtas', slug='kurtas')
        d = Design.objects.create(tailor=self.tailor, category=cat, name='Old name', description='d', price=500)
        self.auth(self.tailor)
        r = self.client.patch(f'/api/v1/designs/{d.id}/', {'name': 'New name', 'price': '650.00'}, format='json')
        self.assertEqual(r.status_code, 200, r.content)
        d.refresh_from_db()
        self.assertEqual((d.name, str(d.price)), ('New name', '650.00'))
        self.auth(self.customer)
        self.assertEqual(self.client.patch(f'/api/v1/designs/{d.id}/', {'name': 'Hacked'}, format='json').status_code, 404)
