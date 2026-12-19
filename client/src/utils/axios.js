import axios from 'axios'
const api = axios.create({ baseURL: '/api', timeout: 35000 })
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token && !config.url.startsWith('/auth/'))
    config.headers.Authorization = 'Bearer ' + token
  return config
})
api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (
      error.response?.status === 401 &&
      error.config.headers.Authorization ===
        'Bearer ' + localStorage.getItem('token')
    )
      window.dispatchEvent(new Event('session-ended'))
    return Promise.reject(error)
  },
)
export const message = (err) =>
  err.response?.data?.message || 'Could not reach Eventora. Please try again.'
export default api
