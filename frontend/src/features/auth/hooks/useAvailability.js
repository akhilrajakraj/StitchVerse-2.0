import { useState } from 'react';
import apiClient from '../../../shared/services/apiClient';

/** Live "already registered?" checks for sign-up forms. Returns [messages, checkEmail, checkPhone, hasTaken]. */
export function useAvailability() {
    const [taken, setTaken] = useState({ email: false, phone: false });

    const check = (field, value, valid) => {
        if (!value || !valid) { setTaken((t) => ({ ...t, [field]: false })); return; }
        apiClient.get('/accounts/availability/', { params: { [field]: value } })
            .then((r) => setTaken((t) => ({ ...t, [field]: !!r.data[`${field}_taken`] })))
            .catch(() => {});
    };

    return {
        emailTaken: taken.email,
        phoneTaken: taken.phone,
        checkEmail: (v) => check('email', v.trim(), /\S+@\S+\.\S+/.test(v)),
        checkPhone: (v) => check('phone', v.trim(), /^\d{10}$/.test(v)),
        anyTaken: taken.email || taken.phone,
    };
}
