import type { FC } from 'react'
import type { ToastState } from '../components/AdminToast'
import type { AdminDictionary } from '../i18n'
import ContactTab from './ContactTab'
import InboxSecurityTab from './InboxSecurityTab'

interface Props {
  dict: AdminDictionary
  onToast: (toast: ToastState) => void
  onChanged?: () => void
}

/** Contact channels + inbox + security — one admin section. */
const ContactInboxTab: FC<Props> = ({ dict, onToast, onChanged }) => (
  <div className="space-y-8">
    <section className="space-y-3">
      <h2 className="text-base font-bold text-[var(--text-primary)]">{dict.contactsSection}</h2>
      <ContactTab dict={dict} onToast={onToast} onSaved={onChanged} />
    </section>
    <InboxSecurityTab dict={dict} onToast={onToast} onChanged={onChanged} />
  </div>
)

export default ContactInboxTab
