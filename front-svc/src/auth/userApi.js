import { AUTH_URL } from './authApi'
import { authedRequest } from './authedRequest'

/**
 * GET /user/ (auth). The full profile: login and registration responses may
 * carry fewer fields, so use this whenever complete data is needed.
 */
export function fetchCurrentUser() {
  return authedRequest(`${AUTH_URL}/user/`)
}

/** PATCH /user/ (auth) with any subset of username, first_name, last_name, bio  ->  the updated User. */
export function patchCurrentUser(patch) {
  return authedRequest(`${AUTH_URL}/user/`, { method: 'PATCH', body: patch })
}

/** POST /password/change/ (auth)  ->  { detail }. The backend's password rules apply; none are assumed here. */
export function changePassword({ old_password, new_password1, new_password2 }) {
  return authedRequest(`${AUTH_URL}/password/change/`, {
    method: 'POST',
    body: { old_password, new_password1, new_password2 },
  })
}
