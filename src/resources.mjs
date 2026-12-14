// 8단계: 서버의 자원 식별 및 구역 분리

export const RESOURCES = Object.freeze({
  MEMO: 'memo',
  MEMO_COLLECTION: 'memo_collection',
  CLASS_NOTICE: 'class_notice',
  INSTRUCTOR: 'instructor_material',
});

export function identifyResource(service, path) {
  if (typeof service !== 'string' ||
      typeof path !== 'string') {
    return null;
  }

  // 경로 우회 및 기능 선택용 쿼리를 허용하지 않습니다.
  if (/[?#%\\]/u.test(path)) {
    return null;
  }

  if (service === 'notes') {
    if (path === '/notes' ||
        path === '/api/memos' ||
        path === '/api/notes') {
      return {
        type: RESOURCES.MEMO_COLLECTION,
        resourceId: 'memo_collection',
        id: null,
      };
    }

    const match =
      /^\/(?:notes|api\/memos|api\/notes)\/([^/]+)$/u.exec(path);

    if (match) {
      const id = match[1];

      if (['.', '..', 'export'].includes(id.toLowerCase()) ||
          /\s/u.test(id)) {
        return null;
      }

      return {
        type: RESOURCES.MEMO,
        resourceId: `memo:${id}`,
        id,
      };
    }
  }

  if (service === 'notices' &&
      ['/notices', '/api/notices'].includes(path)) {
    return {
      type: RESOURCES.CLASS_NOTICE,
      resourceId: 'class_notice',
      id: null,
    };
  }

  if (service === 'instructor') {
    const match =
      /^\/(?:instructor|api\/instructor)\/([^/]+)$/u.exec(path);

    if (match &&
        !['.', '..', 'export'].includes(match[1].toLowerCase()) &&
        !/\s/u.test(match[1])) {
      return {
        type: RESOURCES.INSTRUCTOR,
        resourceId: `instructor_material:${match[1]}`,
        id: match[1],
      };
    }
  }

  return null;
}