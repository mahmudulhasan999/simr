import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { Session } from '@supabase/supabase-js'
import { Trash2, Plus, LogOut, CheckCircle2, Circle, Loader2 } from 'lucide-react'
import { Toaster, toast } from 'react-hot-toast'
import './App.css'

interface Task {
  id: string
  title: string
  is_complete: boolean
  user_id: string
  created_at: string
}

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [newTask, setNewTask] = useState('')
  const [loading, setLoading] = useState(true)
  const [authLoading, setAuthLoading] = useState(false)

  // Auth Form State
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) fetchTasks()
  }, [session])

  const fetchTasks = async () => {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) console.error('Error fetching tasks:', error)
    else setTasks(data || [])
  }

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setAuthLoading(true)
    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
        })
        if (error) throw error
        toast.success('Account created! You can now log in.')
        setIsSignUp(false)
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
        if (error) throw error
        toast.success('Welcome back!')
      }
    } catch (error: any) {
      toast.error(error.message)
    } finally {
      setAuthLoading(false)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setTasks([])
    toast.success('Logged out successfully')
  }

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTask.trim() || !session) return

    const { data, error } = await supabase
      .from('tasks')
      .insert([{ title: newTask, user_id: session.user.id, is_complete: false }])
      .select()

    if (error) {
      toast.error('Error adding task')
    } else {
      setTasks([data[0], ...tasks])
      setNewTask('')
      toast.success('Task added')
    }
  }

  const toggleTask = async (id: string, is_complete: boolean) => {
    // Optimistic update
    setTasks(tasks.map(t => t.id === id ? { ...t, is_complete: !is_complete } : t))

    const { error } = await supabase
      .from('tasks')
      .update({ is_complete: !is_complete })
      .eq('id', id)

    if (error) {
      toast.error('Error updating task')
      fetchTasks() // Revert on error
    }
  }

  const deleteTask = async (id: string) => {
    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', id)

    if (error) {
      toast.error('Error deleting task')
    } else {
      setTasks(tasks.filter(t => t.id !== id))
      toast.success('Task deleted')
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: 'var(--color-bg)' }}>
        <Loader2 className="loading-spinner" style={{ width: 40, height: 40, color: 'var(--color-primary)' }} />
      </div>
    )
  }

  if (!session) {
    return (
      <div className="container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <Toaster position="top-center" />
        <div className="card" style={{ width: '100%', maxWidth: '400px' }}>
          <h1 style={{ marginBottom: '1.5rem', textAlign: 'center', color: 'var(--color-text-main)' }}>
            {isSignUp ? 'Create Account' : 'Welcome Back'}
          </h1>
          <form onSubmit={handleAuth}>
            <div className="input-group">
              <label className="input-label">Email</label>
              <input
                type="email"
                className="input-field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="input-group">
              <label className="input-label">Password</label>
              <input
                type="password"
                className="input-field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn" style={{ width: '100%', marginTop: '1rem' }} disabled={authLoading}>
              {authLoading ? <Loader2 className="loading-spinner" /> : (isSignUp ? 'Sign Up' : 'Sign In')}
            </button>
          </form>
          <p style={{ marginTop: '1rem', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
            {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              className="btn-secondary"
              style={{ padding: '0.2rem 0.5rem', fontSize: '0.9rem', display: 'inline' }}
              onClick={() => setIsSignUp(!isSignUp)}
            >
              {isSignUp ? 'Log In' : 'Sign Up'}
            </button>
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="container">
      <Toaster position="top-center" />

      {/* Header */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 700 }}>TaskMaster</h1>
          <p style={{ color: 'var(--color-text-muted)' }}>Manage your tasks efficiently</p>
        </div>
        <button onClick={handleLogout} className="btn btn-secondary">
          <LogOut size={18} />
          Sign Out
        </button>
      </header>

      {/* Add Task */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <form onSubmit={addTask} style={{ display: 'flex', gap: '1rem' }}>
          <input
            type="text"
            className="input-field"
            style={{ flex: 1 }}
            placeholder="Add a new task..."
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
          />
          <button type="submit" className="btn">
            <Plus size={20} />
            Add Task
          </button>
        </form>
      </div>

      {/* Task List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {tasks.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>
            <p>No tasks yet. Add one above!</p>
          </div>
        ) : (
          tasks.map(task => (
            <div key={task.id} className="card" style={{
              padding: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              transition: 'all 0.2s',
              opacity: task.is_complete ? 0.6 : 1
            }}>
              <button
                onClick={() => toggleTask(task.id, task.is_complete)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: task.is_complete ? 'var(--color-success)' : 'var(--color-text-muted)' }}
              >
                {task.is_complete ? <CheckCircle2 size={24} /> : <Circle size={24} />}
              </button>

              <span style={{
                flex: 1,
                textDecoration: task.is_complete ? 'line-through' : 'none',
                color: task.is_complete ? 'var(--color-text-muted)' : 'var(--color-text-main)'
              }}>
                {task.title}
              </span>

              <button
                onClick={() => deleteTask(task.id)}
                className="btn-danger"
                style={{
                  borderRadius: '50%',
                  width: '36px',
                  height: '36px',
                  padding: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Footer Info */}
      <div style={{ marginTop: '3rem', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>
        <p>Make sure to create a 'tasks' table in Supabase with RLS policies enabled.</p>
        <code style={{ background: 'rgba(0,0,0,0.2)', padding: '0.5rem', borderRadius: '4px', display: 'block', marginTop: '1rem', overflowX: 'auto' }}>
          create table tasks (
          id uuid default gen_random_uuid() primary key,
          created_at timestamp with time zone default timezone('utc'::text, now()) not null,
          title text not null,
          is_complete boolean default false,
          user_id uuid references auth.users not null
          );
        </code>
      </div>
    </div>
  )
}

export default App
