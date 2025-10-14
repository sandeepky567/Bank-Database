import React, { useState } from 'react'

export default function Admin(){
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [accounts, setAccounts] = useState([])
  const [query, setQuery] = useState('')

  async function view(){
    setError('')
    try{
      const res = await fetch('/api/admin/accounts', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ admin_pin: pin }) })
      const data = await res.json()
      if(!res.ok) return setError(data.message || 'Forbidden')
      setAccounts(data)
    }catch(e){ setError('Server error') }
  }

  function filtered(){
    const q = query.toLowerCase().trim()
    if(!q) return accounts
    return accounts.filter(a=> (a.account_number||'').toString().toLowerCase().includes(q) || (a.name||'').toLowerCase().includes(q) )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto bg-white p-6 rounded shadow">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold">Admin — Accounts</h2>
          <div>
            <button onClick={()=>window.location.href='/dashboard'} className="px-3 py-1 bg-gray-100 rounded mr-2">Home</button>
            <button onClick={()=>{ localStorage.removeItem('accountNumber'); window.location.href='/login' }} className="px-3 py-1 bg-gray-100 rounded">Logout</button>
          </div>
        </div>

        <div className="mt-4 flex items-center space-x-2">
          <input value={pin} onChange={e=>setPin(e.target.value)} placeholder="Admin PIN" className="p-2 border rounded w-40" />
          <button onClick={view} className="px-3 py-2 bg-amber-500 text-white rounded">View</button>
          <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search" className="p-2 border rounded ml-4" />
        </div>

        {error && <div className="text-red-600 mt-3">{error}</div>}

        <div className="mt-4 overflow-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-600"><tr>
              <th className="p-2 text-left">Account#</th>
              <th className="p-2 text-left">Customer</th>
              <th className="p-2 text-left">Name</th>
              <th className="p-2 text-left">Type</th>
              <th className="p-2 text-right">Balance</th>
              <th className="p-2">Status</th>
            </tr></thead>
            <tbody>
              {filtered().map((a, i)=> (
                <tr key={a.account_number} className={i%2? 'bg-gray-50' : 'bg-white'}>
                  <td className="p-3 font-medium text-amber-600">{a.account_number}</td>
                  <td className="p-3">{(a.customer_id||'').slice(0,12)}</td>
                  <td className="p-3">{a.name}</td>
                  <td className="p-3">{a.account_type}</td>
                  <td className="p-3 text-right">₹{(a.balance||0).toFixed(2)}</td>
                  <td className="p-3">{a.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
