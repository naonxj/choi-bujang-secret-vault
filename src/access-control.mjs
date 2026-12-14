// 8단계: 서버 API 접근 거부 및 최소 보안 로그

export function denyAccess(response, status, reason, resourceType) {
  console.warn(JSON.stringify({
    event: 'access_denied',
    resourceType,
    reason
  }));

  return response.status(status).json({
    error: reason
  });
}