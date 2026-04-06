import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ForgeProvider } from './context/ForgeContext'
import Landing from './components/Landing'
import IdeaForge from './components/IdeaForge'
import BuildBrief from './components/BuildBrief'
import DailyCheckin from './components/DailyCheckin'
import PublicLog from './components/PublicLog'

export default function App() {
  return (
    <ForgeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/forge" element={<IdeaForge />} />
          <Route path="/brief" element={<BuildBrief />} />
          <Route path="/checkin" element={<DailyCheckin />} />
          <Route path="/log/:username" element={<PublicLog />} />
        </Routes>
      </BrowserRouter>
    </ForgeProvider>
  )
}
