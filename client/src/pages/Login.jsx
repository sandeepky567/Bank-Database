import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function Login(){
  const [acc, setAcc] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ name: '', age: '', account_type: 'Savings', initial_balance: '', password: '' })
  const navigate = useNavigate()

  async function handleLogin(e){
    e.preventDefault()
    setError('')
    try{
      const res = await fetch('/api/login', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ account_number: acc, password }) })
      const data = await res.json()
      if(!res.ok) return setError(data.message || 'Login failed')
      localStorage.setItem('accountNumber', data.account_number)
      navigate('/dashboard')
    }catch(err){ setError('Server error') }
  }

  async function handleCreate(e){
    e.preventDefault()
    setError('')
    // basic validation
    if(!form.name || !form.age || Number(form.age) < 18) return setError('Provide a valid name and age >= 18')
    if(!form.password || form.password.length < 4) return setError('Password min 4 chars')
    try{
      const payload = { name: form.name, age: Number(form.age), account_type: form.account_type, initial_balance: Number(form.initial_balance) || 0, password: form.password }
      const res = await fetch('/api/create-account', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload) })
      const data = await res.json()
      if(!res.ok) return setError(data.message || 'Create failed')
      localStorage.setItem('accountNumber', data.account_number)
      navigate('/dashboard')
    }catch(err){ setError('Server error') }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded shadow w-full max-w-2xl">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <h2 className="text-2xl font-bold mb-4">Login</h2>
            {error && <div className="mb-3 text-red-600">{error}</div>}
            <form onSubmit={handleLogin} className="space-y-3">
              <input placeholder="Account number" value={acc} onChange={e=>setAcc(e.target.value)} className="w-full p-2 border rounded" />
              <input placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)} type="password" className="w-full p-2 border rounded" />
              <div className="flex items-center justify-start">
                <button className="px-4 py-2 bg-amber-500 text-white rounded">Login</button>
              </div>
            </form>
          </div>

          <div>
            <h2 className="text-2xl font-bold mb-4">Create account</h2>
            <form onSubmit={handleCreate} className="space-y-3">
              <input placeholder="Full name" value={form.name} onChange={e=>setForm({...form, name: e.target.value})} className="w-full p-2 border rounded" />
              <div className="flex gap-2">
                <input placeholder="Age" value={form.age} onChange={e=>setForm({...form, age: e.target.value})} type="number" className="w-24 p-2 border rounded" />
                <select value={form.account_type} onChange={e=>setForm({...form, account_type: e.target.value})} className="p-2 border rounded">
                  <option>Savings</option>
                  <option>Current</option>
                </select>
                <input placeholder="Initial balance" value={form.initial_balance} onChange={e=>setForm({...form, initial_balance: e.target.value})} type="number" className="p-2 border rounded" />
              </div>
              <input placeholder="Password (min 4 chars)" value={form.password} onChange={e=>setForm({...form, password: e.target.value})} type="password" className="w-full p-2 border rounded" />
              <div className="flex items-center justify-start">
                <button className="px-4 py-2 bg-amber-500 text-white rounded">Create account</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
