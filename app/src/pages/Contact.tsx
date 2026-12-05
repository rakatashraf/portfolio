import { useState, type FormEvent } from 'react'
import Reveal from '../components/Reveal'
import { useSearchParams } from 'react-router-dom'
import { contactEndpoint } from '../editorial'
import { backendConfig } from '../backend'
import { pillars, profile } from '../content'
import './Contact.css'
import '../components/buttons.css'

const inquiryTypes = () => [...pillars.map((p) => p.title), 'Recruitment / career opportunity', 'Research collaboration', 'Something else']

type FormErrors = {
  name?: string
  email?: string
  message?: string
}

export default function Contact() {
  const INQUIRY_TYPES=inquiryTypes()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [organization, setOrganization] = useState('')
  const [params] = useSearchParams()
  const requested = params.get('inquiry')
  const [inquiryType, setInquiryType] = useState<string>(INQUIRY_TYPES.find((type) => type === requested) ?? INQUIRY_TYPES[0])
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [status, setStatus] = useState('')
  const [copied, setCopied] = useState(false)
  const [sending, setSending] = useState(false)
  const [honeypot, setHoneypot] = useState('')

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopied(true)
      setStatus('Email address copied to your clipboard.')
    } catch {
      setCopied(false)
      setStatus('Copy did not work in this browser — the address is rakatbinashraf@gmail.com.')
    }
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: FormErrors = {}
    if (!name.trim()) nextErrors.name = 'Please enter your name.'
    if (!email.trim()) {
      nextErrors.email = 'Please enter your email address.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'That email address does not look complete — please check it.'
    }
    if (!message.trim()) nextErrors.message = 'Please write a short message.'
    if (name.trim().length > 100) nextErrors.name = 'Use 100 characters or fewer.'
    if (email.trim().length > 200) nextErrors.email = 'Use 200 characters or fewer.'
    if (message.trim().length > 1500) nextErrors.message = 'Use 1,500 characters or fewer.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setStatus('Please fix the highlighted fields, then try again.')
      return
    }

    const subject = `Portfolio inquiry: ${inquiryType} — ${name.trim()}`
    const bodyLines = [
      `Name: ${name.trim()}`,
      `Email: ${email.trim()}`,
      organization.trim() ? `Organization: ${organization.trim()}` : '',
      `Inquiry type: ${inquiryType}`,
      '',
      message.trim(),
    ]
    const mailto = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.filter(Boolean).join('\n'))}`
    if (contactEndpoint) {
      setSending(true)
      setStatus('Submitting your message…')
      try {
        const response = await fetch(contactEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: backendConfig.anonKey }, body: JSON.stringify({ name: name.trim(), email: email.trim(), message: [`Inquiry type: ${inquiryType}`, organization.trim() ? `Organization: ${organization.trim()}` : '', message.trim()].filter(Boolean).join('\n'), website: honeypot }), signal: AbortSignal.timeout(12000) })
        const result = await response.json()
        if (!response.ok || result.ok !== true) throw new Error('Delivery unavailable')
        setStatus('Message received. Thank you for reaching out.')
        setMessage('')
      } catch {
        setStatus('The message could not be confirmed. Your text is retained. Please retry or open an email draft below.')
      } finally { setSending(false) }
      return
    }
    window.location.href = mailto
    setStatus(
      'Your email app should now open with a draft ready to send. Nothing is sent until you press send in your email app.',
    )
  }

  return (
    <>
      <section className="section page-head" aria-labelledby="contact-heading">
        <div className="wrap">
          <p className="eyebrow">Contact</p>
          <h1 id="contact-heading">Get in touch</h1>
          <p className="lede">
            Have a project, role or research collaboration in mind? Share what you are working on and the outcome you want to achieve.
          </p>
        </div>
      </section>

      <Reveal>
        <section className="section contact-options" aria-labelledby="contact-options-heading">
          <div className="wrap">
            <h2 id="contact-options-heading">Direct ways to reach Rakat</h2>
            <ul className="contact-cards">
              <li>
                <h3>Email</h3>
                <p>{profile.email}</p>
                <p className="contact-card-actions">
                  <a className="btn btn-small" href={`mailto:${profile.email}`}>
                    Open email app
                  </a>{' '}
                  <button type="button" className="btn btn-ghost btn-small" onClick={copyEmail}>
                    {copied ? 'Copied ✓' : 'Copy address'}
                  </button>
                </p>
              </li>
              <li>
                <h3>LinkedIn</h3>
                <p>Connect and message on LinkedIn.</p>
                <p>
                  <a
                    className="btn btn-ghost btn-small"
                    href={profile.linkedin}
                    target="_blank"
                    rel="noreferrer"
                  >
                    linkedin.com/in/rakatashraf1 <span aria-hidden="true">↗</span>
                  </a>
                </p>
              </li>
              <li>
                <h3>GitHub</h3>
                <p>See the code behind the flagship projects.</p>
                <p>
                  <a
                    className="btn btn-ghost btn-small"
                    href={profile.github}
                    target="_blank"
                    rel="noreferrer"
                  >
                    github.com/rakatashraf <span aria-hidden="true">↗</span>
                  </a>
                </p>
              </li>
            </ul>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="section" aria-labelledby="contact-form-heading">
          <div className="wrap contact-form-wrap">
            <h2 id="contact-form-heading">Write a message</h2>
            <p>
              {contactEndpoint ? 'Send a message directly, or use the email option above.' : <>Fill in the form and open an email draft. <strong>Nothing is sent until you press send in your email app.</strong></>}
            </p>
            <form className="contact-form" onSubmit={onSubmit} noValidate>
              <div hidden aria-hidden="true"><label htmlFor="contact-website">Leave empty</label><input id="contact-website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} /></div>
              <div className="form-field">
                <label htmlFor="contact-name">Your name *</label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'contact-name-error' : undefined}
                />
                {errors.name && (
                  <p className="field-error" id="contact-name-error" role="alert">
                    {errors.name}
                  </p>
                )}
              </div>
              <div className="form-field">
                <label htmlFor="contact-email">Your email *</label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'contact-email-error' : undefined}
                />
                {errors.email && (
                  <p className="field-error" id="contact-email-error" role="alert">
                    {errors.email}
                  </p>
                )}
              </div>
              <div className="form-field">
                <label htmlFor="contact-org">Organization (optional)</label>
                <input
                  id="contact-org"
                  name="organization"
                  type="text"
                  autoComplete="organization"
                  maxLength={120}
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="contact-type">Inquiry type</label>
                <select
                  id="contact-type"
                  name="inquiryType"
                  value={inquiryType}
                  onChange={(e) => setInquiryType(e.target.value)}
                >
                  {INQUIRY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="contact-message">Message *</label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={6}
                  maxLength={1500}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? 'contact-message-error' : undefined}
                />
                {errors.message && (
                  <p className="field-error" id="contact-message-error" role="alert">
                    {errors.message}
                  </p>
                )}
              </div>
              <p>
                <button type="submit" className="btn" disabled={sending}>
                  {sending ? 'Sending…' : contactEndpoint ? 'Send message' : 'Open email draft'} <span className="btn-arrow" aria-hidden="true">→</span>
                </button>{' '}
                {contactEndpoint && <a className="btn btn-ghost" href={`mailto:${profile.email}?subject=${encodeURIComponent(inquiryType)}&body=${encodeURIComponent(message)}`}>Open email draft instead</a>}
              </p>
              {status && (
                <p className="form-status" role="status">
                  {status}
                </p>
              )}
            </form>
          </div>
        </section>
      </Reveal>
    </>
  )
}
