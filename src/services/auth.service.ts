import { supabase } from '@/lib/supabase'
import type { Profile } from '@/types/domain'

export const authService = {
  async signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  },
  async signUp(email: string, password: string, firstName: string, lastName?: string) {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { first_name: firstName, last_name: lastName ?? '' } },
    })
    if (error) throw error
  },
  async requestPasswordReset(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) throw error
  },
  async signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  },
  async getProfile(userId: string): Promise<Profile | null> {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, first_name, last_name, phone, role')
      .eq('id', userId)
      .maybeSingle()
    if (error) throw error
    return data
  },
  async updateProfile(
    userId: string,
    input: { firstName: string; lastName?: string; phone?: string },
  ): Promise<Profile> {
    const { data, error } = await supabase
      .from('profiles')
      .update({
        first_name: input.firstName,
        last_name: input.lastName || null,
        phone: input.phone || null,
      })
      .eq('id', userId)
      .select('id, first_name, last_name, phone, role')
      .single()
    if (error) throw error
    return data
  },
}
