import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Admin from './pages/Admin'

export default function App(){
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login/>} />
      <Route path="/dashboard" element={<Protected><Dashboard/></Protected>} />
      <Route path="/admin" element={<Admin/>} />
      <Route path="*" element={<div className="p-8">Not Found</div>} />
    </Routes>
  )
}

function Protected({ children }){
  const acc = localStorage.getItem('accountNumber')
  if(!acc) return <Navigate to="/login" replace />
  return children
}
