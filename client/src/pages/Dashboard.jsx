import React, { useEffect, useState } from 'react'

export default function Dashboard(){
  const [account, setAccount] = useState(null)
  const [amount, setAmount] = useState('')
  const [target, setTarget] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(()=>{ fetchAccount() }, [])

  async function fetchAccount(){
    const acc = localStorage.getItem('accountNumber')
    if(!acc) return
    try{
      const res = await fetch(`/api/accounts/${acc}`)
      const data = await res.json()
      if(res.ok) setAccount(data)
    }catch(e){}
  }

  async function deposit(){
    setMsg('')
    const acc = localStorage.getItem('accountNumber')
    try{
      const res = await fetch('/api/deposit', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ account_number: acc, amount: Number(amount) }) })
      const data = await res.json()
      if(!res.ok) return setMsg(data.message || 'Failed')
      setMsg('Deposit successful')
      fetchAccount()
    }catch(e){ setMsg('Server error') }
  }

  async function withdraw(){
    setMsg('')
    const acc = localStorage.getItem('accountNumber')
    try{
      const res = await fetch('/api/withdraw', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ account_number: acc, amount: Number(amount) }) })
      const data = await res.json()
      if(!res.ok) return setMsg(data.message || 'Failed')
      setMsg('Withdraw successful')
      fetchAccount()
    }catch(e){ setMsg('Server error') }
  }

  async function transfer(){
    setMsg('')
    const source = localStorage.getItem('accountNumber')
    try{
      const res = await fetch('/api/transfer', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ source, target, amount: Number(amount) }) })
      const data = await res.json()
      if(!res.ok) return setMsg(data.message || 'Failed')
      setMsg('Transfer complete')
      fetchAccount()
    }catch(e){ setMsg('Server error') }
  }

  function logout(){ localStorage.removeItem('accountNumber'); window.location.href='/login' }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto bg-white p-6 rounded shadow">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold">Dashboard</h2>
          <div className="space-x-2">
            <button onClick={()=>window.location.href='/admin'} className="px-3 py-1 bg-gray-100 rounded">Admin</button>
            <button onClick={logout} className="px-3 py-1 bg-gray-100 rounded">Logout</button>
          </div>
        </div>

        <div className="mt-4">
          {account ? (
            <div>
              <div className="text-lg font-medium">{account.name} — {account.account_number}</div>
              <div className="text-2xl font-bold mt-2">₹{(account.balance||0).toFixed(2)}</div>
            </div>
          ) : (<div>Loading...</div>)}
        </div>

        <div className="mt-6 grid grid-cols-3 gap-3">
          <input value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Amount" className="p-2 border rounded col-span-1" />
          <input value={target} onChange={e=>setTarget(e.target.value)} placeholder="Target account (for transfer)" className="p-2 border rounded col-span-1" />
          <div className="flex space-x-2">
            <button onClick={deposit} className="px-3 py-2 bg-amber-500 text-white rounded">Deposit</button>
            <button onClick={withdraw} className="px-3 py-2 bg-amber-500 text-white rounded">Withdraw</button>
            <button onClick={transfer} className="px-3 py-2 bg-gray-100 rounded">Transfer</button>
          </div>
        </div>

        {msg && <div className="mt-4 text-sm text-green-700">{msg}</div>}
      </div>
    </div>
  )
}
