import { Routes, Route, Link } from 'react-router-dom'
import ComplaintsPage from './pages/ComplaintsPage'

export default function App() {
  return (
    <>
      <header><Link to="/">Бюро нелепых жалоб</Link></header>
      <Routes>
        <Route path="/" element={<ComplaintsPage />} />
      </Routes>
    </>
  )
}