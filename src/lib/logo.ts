import { supabase } from './supabase'

export async function getLogoUrl(logoPath: string | null | undefined): Promise<string | null> {
  if (!logoPath) return null
  const { data, error } = await supabase.storage.from('school-logos').createSignedUrl(logoPath, 3600)
  if (error || !data?.signedUrl) return null
  return data.signedUrl
}

export async function uploadLogo(schoolId: string, file: File): Promise<string | null> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'png'
  const path = `${schoolId}/logo.${ext}`
  const { error } = await supabase.storage.from('school-logos').upload(path, file, { upsert: true })
  if (error) return null
  return path
}
