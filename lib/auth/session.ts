import { auth } from "./auth"

export async function getSession() {
  try {
    const session = await auth()
    if (!session) return null
    
    // Validate session has required fields
    if (!session.user?.email || !session.user?.id) {
      console.error("Invalid session structure:", session)
      return null
    }
    
    return session
  } catch (error) {
    console.error("Session error:", error)
    return null
  }
}

export async function requireAuth() {
  const session = await getSession()
  
  if (!session?.user) {
    return null
  }

  return session
} 