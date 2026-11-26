import { track } from '$lib/analytics/function/async-post/track/index';
import type { Status } from '$lib/landing/type/alias/contact-form-status/index';
export function contactFormState() {
    let status = $state<Status>('idle');
    let errorMsg = $state('');
    let touched = $state(false);
    const initialForm = {
        name: '',
        phone: '',
        telegram: '',
        email: '',
        child_age: '',
        message: '',
        consent: false
    };
    let form = $state({ ...initialForm });
    function handleFocus() {
        if (!touched) {
            touched = true;
            track('form_start', { section_id: 'contact', button_id: 'lead-form' });
        }
    }
    async function handleSubmit(e: SubmitEvent) {
        e.preventDefault();
        if (!form.name.trim()) {
            errorMsg = 'Пожалуйста, введите ваше имя';
            return;
        }
        if (!form.consent) {
            errorMsg = 'Необходимо согласие на обработку данных';
            return;
        }
        status = 'loading';
        errorMsg = '';
        const params = new URLSearchParams(window.location.search);
        try {
            const res = await fetch('/api/leads', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...form,
                    utm_source: params.get('utm_source'),
                    utm_medium: params.get('utm_medium'),
                    utm_campaign: params.get('utm_campaign'),
                    section_id: 'contact'
                })
            });
            const data = await res.json();
            if (res.ok && data.success) {
                status = 'success';
                form = { ...initialForm };
                touched = false;
            }
            else {
                status = 'error';
                errorMsg = data.error ?? 'Произошла ошибка. Попробуйте снова.';
            }
        }
        catch {
            status = 'error';
            errorMsg = 'Ошибка сети. Проверьте соединение и попробуйте снова.';
        }
    }
    return {
        get status() { return status; }, set status(value) { status = value; },
        get errorMsg() { return errorMsg; }, set errorMsg(value) { errorMsg = value; },
        get touched() { return touched; }, set touched(value) { touched = value; },
        get form() { return form; }, set form(value) { form = value; },
        handleFocus,
        handleSubmit,
        get initialForm() { return initialForm; }
    };
}
export default contactFormState;
