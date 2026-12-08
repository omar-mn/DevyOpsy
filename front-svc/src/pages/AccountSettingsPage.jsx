import { useEffect, useState } from 'react'
import './AccountSettingsPage.css'
import '../applications/Applications.css'
import '../components/dashboard/Dashboard.css'
import { changePassword } from '../auth/userApi'
import useAuth from '../auth/useAuth'
import useAuthForm, { NoChangesError } from '../auth/useAuthForm'
import Avatar from '../components/Avatar'
import FormAlert from '../components/forms/FormAlert'
import PasswordField from '../components/forms/PasswordField'
import SubmitButton from '../components/forms/SubmitButton'
import TextField from '../components/forms/TextField'
import { ErrorBlock, LoadingBlock } from '../components/PageState'
import { displayName } from '../auth/userDisplay'
import { useDocumentTitle } from '../hooks'
import { getErrorMessage } from '../services/errors'

const PROFILE_FIELDS = ['username', 'first_name', 'last_name', 'bio']
const PROFILE_MAP = Object.fromEntries(PROFILE_FIELDS.map((f) => [f, f]))
const PASSWORD_MAP = { old_password: 'old_password', new_password1: 'new_password1', new_password2: 'new_password2' }
const PASSWORD_INITIAL = { old_password: '', new_password1: '', new_password2: '' }

const profileValues = (user) => Object.fromEntries(PROFILE_FIELDS.map((f) => [f, user[f] ?? '']))

function ProfileForm({ user }) {
  const { updateProfile } = useAuth()
  const [savedSnapshot, setSavedSnapshot] = useState(null)

  const { values, fieldProps, handleSubmit, formError, submitting } = useAuthForm({
    initialValues: profileValues(user),
    fieldMap: PROFILE_MAP,
    validate: (v) => (v.username.trim() ? {} : { username: 'Enter a username.' }),
    // Only fields that differ from the current profile are sent. On success the
    // shared user state is replaced, so the sidebar and dashboard follow.
    submit: async (v) => {
      const patch = {}
      for (const field of PROFILE_FIELDS) {
        const next = v[field].trim()
        if (next !== (user[field] ?? '').trim()) patch[field] = next
      }
      if (Object.keys(patch).length === 0) throw new NoChangesError()
      setSavedSnapshot(null)
      const updated = await updateProfile(patch)
      setSavedSnapshot(JSON.stringify(profileValues(updated)))
    },
  })
  const showSaved = savedSnapshot !== null && savedSnapshot === JSON.stringify(values)

  return (
    <section className="panel" aria-labelledby="profile-title">
      <div className="panel-head"><h2 id="profile-title">Profile</h2></div>
      <div className="panel-body">
        <div className="profile-id">
          <Avatar name={displayName(user)} src={user.profileImage} />
          <div>
            <div className="profile-name">{displayName(user)}</div>
            <div className="profile-email">{user.email}</div>
          </div>
        </div>
        <form className="form" onSubmit={handleSubmit} noValidate aria-label="Profile information">
          <FormAlert>{formError}</FormAlert>
          <FormAlert tone="success">{showSaved ? 'Profile updated.' : ''}</FormAlert>
          <div className="form-grid">
            <div className="span-2">
              <TextField id="profile-email" label="Email" value={user.email ?? ''} readOnly hint="Your email address can't be changed here." />
            </div>
            <div className="span-2">
              <TextField id="profile-username" label="Username" autoComplete="username" autoCapitalize="none" spellCheck={false} disabled={submitting} {...fieldProps('username')} />
            </div>
            <TextField id="profile-first-name" label="First name" autoComplete="given-name" disabled={submitting} {...fieldProps('first_name')} />
            <TextField id="profile-last-name" label="Last name" autoComplete="family-name" disabled={submitting} {...fieldProps('last_name')} />
            <div className="span-2">
              <TextField id="profile-bio" label="Bio" multiline rows={4} disabled={submitting} {...fieldProps('bio')} />
            </div>
          </div>
          <div className="form-actions">
            <SubmitButton loading={submitting} loadingLabel="Saving…">Save profile</SubmitButton>
          </div>
        </form>
      </div>
    </section>
  )
}

function PasswordForm() {
  const [saved, setSaved] = useState(false)

  const { values, fieldProps, handleSubmit, formError, submitting, reset } = useAuthForm({
    initialValues: PASSWORD_INITIAL,
    fieldMap: PASSWORD_MAP,
    validate: (v) => {
      const errors = {}
      if (!v.old_password) errors.old_password = 'Enter your current password.'
      if (!v.new_password1) errors.new_password1 = 'Enter a new password.'
      if (!v.new_password2) errors.new_password2 = 'Confirm your new password.'
      else if (v.new_password1 && v.new_password2 !== v.new_password1) errors.new_password2 = 'Passwords do not match.'
      return errors
    },
    submit: async (v) => {
      setSaved(false)
      await changePassword(v)
      reset() // clear all three fields
      setSaved(true)
    },
  })
  const untouched = !Object.values(values).some(Boolean)

  return (
    <section className="panel" aria-labelledby="password-title">
      <div className="panel-head"><h2 id="password-title">Change password</h2></div>
      <div className="panel-body">
        <form className="form" onSubmit={handleSubmit} noValidate aria-label="Change password">
          <FormAlert>{formError}</FormAlert>
          <FormAlert tone="success">{saved && untouched ? 'Password updated.' : ''}</FormAlert>
          <PasswordField id="pw-old" label="Current password" autoComplete="current-password" disabled={submitting} {...fieldProps('old_password')} />
          <PasswordField id="pw-new" label="New password" autoComplete="new-password" disabled={submitting} {...fieldProps('new_password1')} />
          <PasswordField id="pw-confirm" label="Confirm new password" autoComplete="new-password" disabled={submitting} {...fieldProps('new_password2')} />
          <div className="form-actions">
            <SubmitButton loading={submitting} loadingLabel="Updating…">Change password</SubmitButton>
          </div>
        </form>
      </div>
    </section>
  )
}

export default function AccountSettingsPage() {
  useDocumentTitle('Account settings — DevyOpsy')
  const { user, refreshUser } = useAuth()
  const [failure, setFailure] = useState(null)

  // Login/registration may return a thinner user than GET /user/; fetch the
  // full profile once if so (shared with the layout's request, no duplicate).
  const complete = Boolean(user) && user.full_name !== undefined
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (complete) return
    refreshUser().then(() => setFailure(null), (error) => setFailure(error))
  }, [complete, attempt, refreshUser])

  let body
  if (complete) {
    body = (
      <>
        <ProfileForm user={user} />
        <PasswordForm />
      </>
    )
  } else if (failure) {
    body = <ErrorBlock title="Couldn't load your profile" message={getErrorMessage(failure)} onRetry={() => { setFailure(null); setAttempt((n) => n + 1) }} />
  } else {
    body = <LoadingBlock label="Loading your profile…" />
  }

  return (
    <div>
      <header className="page-head">
        <div>
          <p className="eyebrow">Account</p>
          <h1>Account Settings</h1>
        </div>
      </header>
      <div className="stack settings-stack">{body}</div>
    </div>
  )
}
