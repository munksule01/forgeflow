import { createContext, useContext, useState } from 'react'

const ForgeContext = createContext(null)

export function ForgeProvider({ children }) {
  const [username, setUsername] = useState('')
  const [projectId, setProjectId] = useState(null)
  const [brief, setBrief] = useState(null)

  return (
    <ForgeContext.Provider value={{ username, setUsername, projectId, setProjectId, brief, setBrief }}>
      {children}
    </ForgeContext.Provider>
  )
}

export function useForge() {
  return useContext(ForgeContext)
}
