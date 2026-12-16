import { readFileSync } from 'node:fs'

import {
  createOperationsSummary,
  summarizeRows
} from '../src/operations-summary.mjs'

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')
  response.setHeader('X-Content-Type-Options', 'nosniff')

  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET')

    return response.status(405).json({
      error: 'METHOD_NOT_ALLOWED'
    })
  }

  const summary = createOperationsSummary()

  try {
    const evidence = JSON.parse(
      readFileSync(
        new URL(
          '../src/operations-evidence.json',
          import.meta.url
        ),
        'utf8'
      )
    )

    if (
      evidence.schema !==
        'byteback.public-evidence.v1' ||
      !Array.isArray(evidence.selfChecks?.rows) ||
      !/^[a-f0-9]{40,64}$/.test(
        evidence.checkedDeployment?.commit ?? ''
      )
    ) {
      throw new Error('INVALID_PUBLIC_EVIDENCE')
    }

    const rows = evidence.selfChecks.rows

    summary.selfChecks = {
      ...summarizeRows(rows),
      rows
    }

    summary.checkedDeployment =
      evidence.checkedDeployment

    summary.evidenceGeneratedAt =
      evidence.generatedAt

    summary.decision.fixture =
      evidence.decisionFixture

    summary.detection.fixture =
      evidence.detectionFixture

    summary.recovery = {
      ...summary.recovery,
      ...evidence.recovery
    }

    // 가상 시험 결과는 실제 운영 엔진 결과로
    // 변경하지 않습니다.

    summary.evidenceStatus =
      'historical_self_check'

  } catch {
    summary.evidenceStatus = 'unavailable'
  }

  return response.status(200).json({
    ...summary,
    generatedAt: new Date().toISOString()
  })
}