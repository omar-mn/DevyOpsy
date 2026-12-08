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

const INITIAL_VALUES = { email: '', username: '', password: '', confirmPassword: '' }

// API field -> form field. The contract names the passwords password1/password2.
const FIELD_MAP = {
  email: 'email',
  username: 'username',
  password1: 'password',
  password2: 'confirmPassword',
}

function validate({ email, username, password, confirmPassword }) {
  const errors = {}
  if (!email.trim()) errors.email = 'Enter your email address.'
  else if (!isValidEmail(email)) errors.email = 'Enter a valid email address.'
  if (!username.trim()) errors.username = 'Choose a username.'
  if (!password) errors.password = 'Choose a password.'
  if (!confirmPassword) errors.confirmPassword = 'Confirm your password.'
  else if (password && confirmPassword !== password) errors.confirmPassword = 'Passwords do not match.'
  return errors
}

export default function RegisterPage() {
  useDocumentTitle('Create your account — DevyOpsy')
  const { register } = useAuth()
  const { fieldProps, handleSubmit, formError, submitting } = useAuthForm({
    initialValues: INITIAL_VALUES,
    fieldMap: FIELD_MAP,
    validate,
    // On success the session starts and GuestOnly redirects the user onward.
    submit: ({ email, username, password, confirmPassword }) =>
      register({
        email: email.trim(),
        username: username.trim(),
        password1: password,
        password2: confirmPassword,
      }),
  })

  return (
    <AuthLayout
      eyebrow="Get started"
      title="Create your DevyOpsy account."
      lede="Connect a repository and go from source code to a deployed application."
      footer={<>Already have an account? <Link to={ROUTES.login}>Sign in</Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate aria-label="Create account">
        <FormAlert>{formError}</FormAlert>
        <TextField
          id="register-email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          disabled={submitting}
          {...fieldProps('email')}
        />
        <TextField
          id="register-username"
          label="Username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          disabled={submitting}
          {...fieldProps('username')}
        />
        <PasswordField
          id="register-password"
          label="Password"
          autoComplete="new-password"
          disabled={submitting}
          {...fieldProps('password')}
        />
        <PasswordField
          id="register-confirm-password"
          label="Confirm password"
          autoComplete="new-password"
          disabled={submitting}
          {...fieldProps('confirmPassword')}
        />
        <SubmitButton loading={submitting} loadingLabel="Creating account…">Create Account</SubmitButton>
      </form>
    </AuthLayout>
  )
}
