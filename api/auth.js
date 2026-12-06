import { createClient } from '@supabase/supabase-js'

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')

  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST')
    return response.status(405).json({
      error: 'METHOD_NOT_ALLOWED'
    })
  }

  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_PUBLISHABLE_KEY

  if (!url || !key) {
    return response.status(500).json({
      error: 'SERVER_CONFIGURATION_ERROR'
    })
  }

  try {
    const supabase = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    })

    const { action, email, password, refresh_token } =
      request.body ?? {}

    if (action === 'login') {
      if (typeof email !== 'string' ||
          typeof password !== 'string' ||
          !email || !password) {
        return response.status(400).json({
          error: 'INVALID_LOGIN_INPUT'
        })
      }

      const { data, error } =
        await supabase.auth.signInWithPassword({
          email,
          password
        })

      if (error || !data.session) {
        return response.status(401).json({
          error: 'LOGIN_FAILED'
        })
      }

      return response.status(200).json({
        session: data.session
      })
    }

    if (action === 'refresh') {
      if (typeof refresh_token !== 'string' ||
          !refresh_token) {
        return response.status(401).json({
          error: 'SESSION_REQUIRED'
        })
      }

      const { data, error } =
        await supabase.auth.refreshSession({
          refresh_token
        })

      if (error || !data.session) {
        return response.status(401).json({
          error: 'SESSION_EXPIRED'
        })
      }

      return response.status(200).json({
        session: data.session
      })
    }

    if (action === 'logout') {
      const authorization = request.headers.authorization

      if (typeof authorization !== 'string' ||
          !authorization.startsWith('Bearer ')) {
        return response.status(401).json({
          error: 'AUTHENTICATION_REQUIRED'
        })
      }

      const token = authorization.slice(7)

      const { data, error } =
        await supabase.auth.getUser(token)

      if (error || !data.user) {
        return response.status(401).json({
          error: 'INVALID_ACCESS_TOKEN'
        })
      }

      const admin = createClient(
        url,
        process.env.SUPABASE_SECRET_KEY,
        {
          auth: {
            persistSession: false,
            autoRefreshToken: false
          }
        }
      )

      const result = await admin.auth.admin.signOut(
        token,
        'local'
      )

      if (result.error) {
        return response.status(400).json({
          error: 'LOGOUT_FAILED'
        })
      }

      return response.status(200).json({
        success: true
      })
    }

    return response.status(400).json({
      error: 'INVALID_ACTION'
    })

  } catch {
    return response.status(500).json({
      error: 'INTERNAL_SERVER_ERROR'
    })
  }
}
