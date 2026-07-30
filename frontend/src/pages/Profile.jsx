import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [allSkills, setAllSkills] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.get('/users/skills').then(({ data }) => setAllSkills(data)).catch(console.error);
    api.get('/auth/me').then(({ data }) => {
      setSelected(new Set(data.skills?.map((s) => s.skill_id) || []));
      setUser(data);
    }).catch(console.error);
  }, [setUser]);

  const toggleSkill = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setMsg('');
    try {
      const { data } = await api.put('/users/profile/skills', { skill_ids: [...selected] });
      setMsg('Skills updated successfully');
      setUser((u) => ({ ...u, skills: data.skills }));
    } catch {
      setMsg('Failed to update skills');
    } finally {
      setSaving(false);
    }
  };

  const grouped = allSkills.reduce((acc, skill) => {
    if (!acc[skill.category]) acc[skill.category] = [];
    acc[skill.category].push(skill);
    return acc;
  }, {});

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-surface-900 dark:text-white">Profile</h1>

      <div className="card mt-6 p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-100 text-2xl font-bold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
            {user?.name?.charAt(0)}
          </div>
          <div>
            <h2 className="text-xl font-semibold text-surface-900 dark:text-white">{user?.name}</h2>
            <p className="text-sm text-surface-500">{user?.email}</p>
            <p className="mt-1 text-sm text-amber-500">
              ★ {Number(user?.rating_avg || 0).toFixed(1)} average rating
            </p>
          </div>
        </div>
      </div>

      <div className="card mt-6 p-6">
        <h3 className="text-lg font-semibold text-surface-900 dark:text-white">Your Skills</h3>
        <p className="mt-1 text-sm text-surface-500">
          Select skills that match what you can offer on campus gigs.
        </p>

        <div className="mt-5 space-y-5">
          {Object.entries(grouped).map(([category, skills]) => (
            <div key={category}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-surface-500">
                {category}
              </p>
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => {
                  const active = selected.has(skill.skill_id);
                  return (
                    <button
                      key={skill.skill_id}
                      onClick={() => toggleSkill(skill.skill_id)}
                      className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                        active
                          ? 'bg-brand-600 text-white'
                          : 'bg-surface-100 text-surface-600 hover:bg-surface-200 dark:bg-surface-700 dark:text-surface-300'
                      }`}
                    >
                      {skill.skill_name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {msg && (
          <p className={`mt-4 text-sm ${msg.includes('success') ? 'text-emerald-600' : 'text-red-600'}`}>
            {msg}
          </p>
        )}

        <button onClick={handleSave} disabled={saving} className="btn-primary mt-5">
          {saving ? 'Saving...' : 'Save Skills'}
        </button>
      </div>
    </div>
  );
}
