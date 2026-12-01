const siteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

interface RecaptchaApi {
  render(container: HTMLElement, options: { sitekey: string }): number;
  getResponse(widgetId: number): string;
  reset(widgetId: number): void;
}

declare global {
  interface Window {
    grecaptcha?: RecaptchaApi;
    onBebrokerRecaptchaReady?: () => void;
  }
}

const widgets = new WeakMap<HTMLFormElement, number>();
let loading: Promise<RecaptchaApi> | undefined;

function loadRecaptcha(): Promise<RecaptchaApi> {
  if (window.grecaptcha?.render) return Promise.resolve(window.grecaptcha);
  if (loading) return loading;

  loading = new Promise((resolve, reject) => {
    if (!siteKey) {
      reject(new Error('VITE_RECAPTCHA_SITE_KEY is not configured'));
      return;
    }

    const script = document.createElement('script');
    const timeout = window.setTimeout(() => fail(), 15000);
    const fail = () => {
      window.clearTimeout(timeout);
      window.onBebrokerRecaptchaReady = undefined;
      script.remove();
      loading = undefined;
      reject(new Error('Failed to load reCAPTCHA'));
    };
    window.onBebrokerRecaptchaReady = () => {
      window.clearTimeout(timeout);
      if (window.grecaptcha?.render) resolve(window.grecaptcha);
      else fail();
    };
    script.src = 'https://www.google.com/recaptcha/api.js?onload=onBebrokerRecaptchaReady&render=explicit&hl=en';
    script.async = true;
    script.defer = true;
    script.addEventListener('error', fail, { once: true });
    document.head.appendChild(script);
  });
  return loading;
}

function setError(form: HTMLFormElement, message: string): void {
  const error = form.querySelector<HTMLElement>('[data-recaptcha-error]');
  if (error) error.textContent = message;
}

export async function initRecaptcha(form: HTMLFormElement): Promise<void> {
  const container = form.querySelector<HTMLElement>('[data-recaptcha]');
  if (!container) return;
  try {
    const api = await loadRecaptcha();
    if (!form.isConnected) return;
    widgets.set(form, api.render(container, { sitekey: siteKey }));
    setError(form, '');
  } catch (error) {
    console.error(error);
    setError(form, 'CAPTCHA could not be loaded. Please try again later.');
  }
}

export function getRecaptchaToken(form: HTMLFormElement): string {
  const widgetId = widgets.get(form);
  const token = widgetId === undefined ? '' : window.grecaptcha?.getResponse(widgetId) ?? '';
  setError(form, token ? '' : 'Please complete the CAPTCHA.');
  return token;
}

export function resetRecaptcha(form: HTMLFormElement): void {
  const widgetId = widgets.get(form);
  if (widgetId !== undefined) window.grecaptcha?.reset(widgetId);
}
