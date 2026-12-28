import { useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { PROFILE } from '../data/profile';

const INITIAL_VALUES = { name: '', email: '', message: '', website: '' };

export default function ContactSection({
  heading = 'Get in touch.',
  note = 'Reach out for internships, backend/AI collaborations, or DevOps projects.',
  links = [],
  onNotify,
}) {
  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const messageRef = useRef(null);

  const validateField = (field, val) => {
    const trimmed = val.trim();
    if (field === 'name') {
      if (!trimmed) return 'Please enter your name.';
      if (trimmed.length < 2) return 'Name should be at least 2 characters.';
    }
    if (field === 'email') {
      if (!trimmed) return 'Please enter your email address.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        return 'Enter a valid email address.';
      }
    }
    if (field === 'message') {
      if (!trimmed) return 'Please enter a message.';
      if (trimmed.length < 5) return 'Message should be at least 5 characters.';
    }
    return '';
  };

  const handleChange = (field) => (e) => {
    const nextVal = e.target.value;
    setValues((prev) => ({ ...prev, [field]: nextVal }));
    if (errors[field] && !validateField(field, nextVal)) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleBlur = (field) => () => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => ({ ...prev, [field]: validateField(field, values[field]) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {
      name: validateField('name', values.name),
      email: validateField('email', values.email),
      message: validateField('message', values.message),
    };
    setErrors(nextErrors);
    setTouched({ name: true, email: true, message: true });

    if (nextErrors.name) return nameRef.current?.focus();
    if (nextErrors.email) return emailRef.current?.focus();
    if (nextErrors.message) return messageRef.current?.focus();

    setSubmitting(true);
    setStatus({ type: '', text: '' });

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim(),
          message: values.message.trim(),
          website: values.website,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Could not deliver message right now.');
      }

      setValues(INITIAL_VALUES);
      setTouched({});
      setStatus({
        type: 'ok',
        text: 'Message received. Thanks for reaching out—I will get back to you soon.',
      });
      onNotify?.('Message delivered');
    } catch (err) {
      setStatus({
        type: 'err',
        text: err.message || 'Delivery failed. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="section reveal-block" id="contact">
      <div className="container">
        <div className="section-header">
          <h2 className="section-title">Contact</h2>
          <span className="work-meta">{PROFILE.location}</span>
        </div>

        <div className="contact-grid">
          <div>
            <h3 className="contact-heading">{heading}</h3>
            <p className="section-note" style={{ maxWidth: '44ch', lineHeight: 1.65 }}>
              {note}
            </p>

            {links.length > 0 && (
              <ul className="links-list" role="list">
                {links.map((link) => (
                  <li key={link.id}>
                    <a
                      href={link.url}
                      target={link.url.startsWith('mailto:') ? undefined : '_blank'}
                      rel={link.url.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                    >
                      <span>{link.label}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span className="links-list-handle">{link.handle}</span>
                        <ArrowUpRight size={14} aria-hidden="true" style={{ color: 'var(--ink-muted)' }} />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <form aria-label="Send a message" onSubmit={handleSubmit} noValidate>
            {/* Hidden spam honeypot */}
            <div style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true">
              <label htmlFor="contact-website">Website</label>
              <input
                id="contact-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={values.website}
                onChange={handleChange('website')}
              />
            </div>

            <div className="form-field">
              <label htmlFor="contact-name">
                Name <span aria-hidden="true">*</span>
              </label>
              <input
                ref={nameRef}
                id="contact-name"
                name="name"
                type="text"
                autoComplete="name"
                enterKeyHint="next"
                required
                value={values.name}
                onChange={handleChange('name')}
                onBlur={handleBlur('name')}
                aria-invalid={touched.name && Boolean(errors.name) ? 'true' : undefined}
                aria-describedby={errors.name ? 'contact-name-err' : undefined}
              />
              <span id="contact-name-err" className="field-error" role="alert">
                {touched.name ? errors.name : ''}
              </span>
            </div>

            <div className="form-field">
              <label htmlFor="contact-email">
                Email <span aria-hidden="true">*</span>
              </label>
              <input
                ref={emailRef}
                id="contact-email"
                name="email"
                type="email"
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                required
                value={values.email}
                onChange={handleChange('email')}
                onBlur={handleBlur('email')}
                aria-invalid={touched.email && Boolean(errors.email) ? 'true' : undefined}
                aria-describedby={errors.email ? 'contact-email-err' : undefined}
              />
              <span id="contact-email-err" className="field-error" role="alert">
                {touched.email ? errors.email : ''}
              </span>
            </div>

            <div className="form-field">
              <label htmlFor="contact-message">
                Message <span aria-hidden="true">*</span>
              </label>
              <textarea
                ref={messageRef}
                id="contact-message"
                name="message"
                required
                minLength={5}
                value={values.message}
                onChange={handleChange('message')}
                onBlur={handleBlur('message')}
                aria-invalid={touched.message && Boolean(errors.message) ? 'true' : undefined}
                aria-describedby={errors.message ? 'contact-message-err' : undefined}
              />
              <span id="contact-message-err" className="field-error" role="alert">
                {touched.message ? errors.message : ''}
              </span>
            </div>

            <button type="submit" className="btn-solid" disabled={submitting}>
              {submitting ? 'Sending...' : 'Send message'}
            </button>

            {status.text && (
              <p
                role="status"
                aria-live="polite"
                style={{
                  marginTop: '0.85rem',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.78rem',
                  color: status.type === 'err' ? 'var(--danger)' : 'var(--ink)',
                }}
              >
                {status.text}
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
