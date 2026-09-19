/**
 * Real backend API calls — separate from `client.ts`'s mock API, which
 * stays untouched and keeps powering the existing Landing/Dashboard/
 * DiagnosticViewer demo flow. This file talks to the actual
 * backend/index.js server documented in documents/FRONTEND_API_CONTRACT.md.
 */

const BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:3000'

export interface RealKnownPerformance {
  official_test_sensitivity: number
  official_test_specificity: number
  official_test_auc: number
  target_sensitivity: number
  target_specificity: number
  meets_target: boolean
}

export interface RealClassification {
  grade: number
  grade_name: string
  grade_probabilities_raw: number[]
  grade_probabilities_calibrated: number[]
  referable: {
    probability: number
    threshold: number
    threshold_source: string
    is_referable: boolean
    known_performance: RealKnownPerformance
  }
}

export interface RealLesionChannel {
  mask_path: string | null
  probability_map_path: string | null
  val_dice: number
  dice_unreliable: boolean
}

export interface RealResult {
  image_id: string
  classification: RealClassification | null
  image_quality: {
    status: string
    quality: 'adequate' | 'borderline' | 'reject'
    reject_reason: string | null
    enhanced_image_path: string | null
  }
  grad_cam: {
    heatmap_path: string
    overlay_path: string
    crop_region: {
      left: number
      top: number
      side: number
      original_width: number
      original_height: number
    }
  } | null
  lesion_segmentation: {
    channels: Record<
      'microaneurysms' | 'haemorrhages' | 'hard_exudates' | 'soft_exudates',
      RealLesionChannel
    >
  } | null
  vessel_segmentation: { mask_path: string } | null
  optic_disc: { status: string; location: { x: number; y: number; radius: number } } | null
  fovea: { status: string; location: { x: number; y: number; score: number } } | null
}

export interface RealUploadResponse {
  success: boolean
  message: string
  image_id: string
  original_filename: string
  uploaded_at: string
  result: RealResult
}

function authHeaders(token: string): HeadersInit {
  return { Authorization: `Bearer ${token}` }
}

export async function login(email: string, password: string) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(data.message ?? `Login failed (${res.status})`)
  }
  return data as { success: true; message: string; token: string; user: { id: string; name: string; email: string; role: string } }
}

export async function uploadImage(file: File, token: string): Promise<RealUploadResponse> {
  const form = new FormData()
  form.append('image', file)

  const res = await fetch(`${BASE}/api/images`, {
    method: 'POST',
    headers: authHeaders(token),
    body: form,
  })
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(data.details ?? data.error ?? `Upload failed (${res.status})`)
  }
  return data as RealUploadResponse
}

export async function getResult(imageId: string, token: string): Promise<RealResult> {
  const res = await fetch(`${BASE}/api/results/${imageId}`, {
    headers: authHeaders(token),
  })
  const data = await res.json()
  if (!res.ok || data.success === false) {
    throw new Error(data.error ?? `Fetching result failed (${res.status})`)
  }
  return data as RealResult
}

/**
 * Fetches an asset image (Grad-CAM overlay, lesion mask, vessel mask) via
 * the authenticated asset route and returns a local object URL usable as
 * an <img src>. The *_path fields in the result JSON are server
 * filesystem paths, not URLs, and cannot be loaded directly.
 */
export async function fetchAssetUrl(
  imageId: string,
  assetType: string,
  token: string,
): Promise<string | null> {
  const res = await fetch(`${BASE}/api/results/${imageId}/assets/${assetType}`, {
    headers: authHeaders(token),
  })
  if (!res.ok) return null
  const blob = await res.blob()
  return URL.createObjectURL(blob)
}

const LESION_CHANNEL_KEYS = ['microaneurysms', 'haemorrhages', 'hard_exudates', 'soft_exudates'] as const

export interface RealAssetBundle {
  overlayUrl: string | null
  vesselUrl: string | null
  lesionUrls: Partial<Record<(typeof LESION_CHANNEL_KEYS)[number], string | null>>
}

/**
 * Fetches every renderable asset for a non-rejected result in parallel.
 * Shared by the upload page and the diagnostic viewer so the asset-route
 * fetching logic (and the auth header handling) lives in one place.
 */
export async function fetchAllRealAssets(result: RealResult, token: string): Promise<RealAssetBundle> {
  const [overlayUrl, vesselUrl] = await Promise.all([
    fetchAssetUrl(result.image_id, 'gradcam_overlay', token),
    fetchAssetUrl(result.image_id, 'vessels', token),
  ])

  const lesionUrls: RealAssetBundle['lesionUrls'] = {}
  const channels = result.lesion_segmentation?.channels
  if (channels) {
    const entries = await Promise.all(
      LESION_CHANNEL_KEYS.map(async (key) => [key, await fetchAssetUrl(result.image_id, key, token)] as const),
    )
    for (const [key, url] of entries) lesionUrls[key] = url
  }

  return { overlayUrl, vesselUrl, lesionUrls }
}
