import { Link } from 'react-router-dom'
import AuthLayout from '../components/auth/AuthLayout'
import FormAlert from '../components/forms/FormAlert'
import PasswordField from '../components/forms/PasswordField'
import SubmitButton from '../components/forms/SubmitButton'
import TextField from '../components/forms/TextField'
import useAuth from '../auth/useAuth'
import useAuthForm from '../auth/useAuthForm'
import { isValidEmail } from '../auth/validation'
import { useDocumentTitle } from '../hooks'
import { ROUTES } from '../routes'

const INITIAL_VALUES = { email: '', password: '' }
const FIELD_MAP = { email: 'email', password: 'password' }

function validate({ email, password }) {
  const errors = {}
  if (!email.trim()) errors.email = 'Enter your email address.'
  else if (!isValidEmail(email)) errors.email = 'Enter a valid email address.'
  if (!password) errors.password = 'Enter your password.'
  return errors
}

export default function LoginPage() {
  useDocumentTitle('Sign in — DevyOpsy')
  const { login } = useAuth()
  const { fieldProps, handleSubmit, formError, submitting } = useAuthForm({
    initialValues: INITIAL_VALUES,
    fieldMap: FIELD_MAP,
    validate,
    // On success the session starts and GuestOnly redirects the user onward.
    submit: ({ email, password }) => login({ email: email.trim(), password }),
  })

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title="Sign in to DevyOpsy."
      lede="Pick up where you left off: your applications, builds and deployments."
      footer={<>New to DevyOpsy? <Link to={ROUTES.register}>Create an account</Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate aria-label="Sign in">
        <FormAlert>{formError}</FormAlert>
        <TextField
          id="login-email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          disabled={submitting}
          {...fieldProps('email')}
        />
        <PasswordField
          id="login-password"
          label="Password"
          autoComplete="current-password"
          disabled={submitting}
          {...fieldProps('password')}
        />
        <SubmitButton loading={submitting} loadingLabel="Signing in…">Sign In</SubmitButton>
      </form>
    </AuthLayout>
  )
}
