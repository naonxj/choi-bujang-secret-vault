import { denyAccess } from '../../src/access-control.mjs'

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')

  if (!request.headers.authorization) {
    return denyAccess(
      response, 401,
      'AUTHENTICATION_REQUIRED',
      'instructor_material'
    )
  }

  // 검증된 강사 권한 계약이 제공되기 전까지 기본 거부합니다.
  return denyAccess(
    response, 403,
    'INSTRUCTOR_ACCESS_FORBIDDEN',
    'instructor_material'
  )
}