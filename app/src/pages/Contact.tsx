import { useState, type FormEvent } from 'react'
import Reveal from '../components/Reveal'
import { useSearchParams } from 'react-router-dom'
import { pillars, profile } from '../content'
import { contactReady, sendInquiry, TurnstileChallenge } from '../contactTransport'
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
  const [sending,setSending]=useState(false),[captcha,setCaptcha]=useState(''),[challenge,setChallenge]=useState(0)
  const direct=contactReady()

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopied(true)
      setStatus('Email address copied to your clipboard.')
    } catch {
      setCopied(false)
      setStatus('Copy did not work in this browser — the address is '+profile.email+'.')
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

    if(sending)return
    if(direct){
      if(!captcha){setStatus('Complete the anti-spam check before sending.');return}
      setSending(true);setStatus('Sending your message…')
      try{await sendInquiry({name:name.trim(),email:email.trim(),organization:organization.trim(),inquiryType,message:message.trim(),captcha});setName('');setEmail('');setOrganization('');setMessage('');setStatus('Your message was accepted for email delivery. Thank you.')}catch(e){setStatus((e instanceof Error?e.message:'Delivery could not be confirmed.')+' You can use the direct email link above instead.')}finally{setSending(false);setCaptcha('');setChallenge(v=>v+1)}
      return
    }
    const subject = `[Portfolio inquiry] ${inquiryType} — ${name.trim()}`
    const bodyLines = [
      `Name: ${name.trim()}`,
      `Email: ${email.trim()}`,
      organization.trim() ? `Organization: ${organization.trim()}` : '',
      `Inquiry type: ${inquiryType}`,
      '',
      message.trim(),
    ]
    const mailto = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.filter(Boolean).join('\n'))}`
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
              {direct?'Send a message directly. Your name, email and message will be delivered to my email inbox.':'Fill in the form and open an email draft. Nothing is sent until you press send in your email app.'}
            </p>
            <form className="contact-form" onSubmit={onSubmit} noValidate>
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
              {direct&&<TurnstileChallenge key={challenge} onToken={setCaptcha}/>}
              <p>
                <button type="submit" className="btn" disabled={sending}>
                  {sending?'Sending…':direct?'Send message':'Open email draft'} <span className="btn-arrow" aria-hidden="true">→</span>
                </button>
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
