import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Bell, LogOut, User, Activity, Menu, X, Check, ShieldAlert } from 'lucide-react';
import api from '../services/api';

const Header = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data);
      setUnreadCount(res.data.filter(n => !n.is_read).length);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
      // Poll notifications every 10 seconds for a real-time experience
      const interval = setInterval(fetchNotifications, 10000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      fetchNotifications();
    } catch (error) {
      console.error('Error marking read:', error);
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      fetchNotifications();
    } catch (error) {
      console.error('Error marking all read:', error);
    }
  };

  const handleFamilyRequestAction = async (notifId, connectionId, action) => {
    try {
      await api.patch(`/family/requests/${connectionId}`, { action });
      await api.patch(`/notifications/${notifId}/read`);
      fetchNotifications();
      if (location.pathname.startsWith('/patient')) {
        window.location.reload();
      }
    } catch (error) {
      console.error('Error responding to family request from notification:', error);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Determine active portal route
  const isPortalActive = (path) => location.pathname.startsWith(path);

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-100 shadow-premium">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20">
          {/* Logo Brand */}
          <div className="flex-shrink-0 flex items-center">
            <Link to="/" className="flex items-center gap-3">
              <img 
                src="/logo.png" 
                alt="Sanjeevani AI Logo" 
                className="h-14 w-auto object-contain"
                onError={(e) => {
                  // Fallback if image doesn't exist
                  e.target.style.display = 'none';
                }}
              />
              <div className="flex flex-col">
                <span className="text-xl font-extrabold text-brand-navy tracking-tight flex items-center gap-1">
                  Sanjeevani <span className="text-brand-dark">AI</span>
                </span>
                <span className="text-[8px] font-semibold text-brand-gray tracking-wider uppercase">
                  One Patient • One Record • Everywhere
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-6">
            {!user ? (
              <>
                <Link 
                  to="/login?portal=admin" 
                  className={`text-sm font-semibold text-brand-navy hover:text-brand-dark transition-colors flex items-center gap-1.5 ${isPortalActive('/login?portal=admin') ? 'text-brand-dark' : ''}`}
                >
                  <Activity size={16} />
                  Hospital Admin
                </Link>
                <Link 
                  to="/login?portal=doctor" 
                  className="text-sm font-semibold text-brand-navy hover:text-brand-dark transition-colors flex items-center gap-1.5"
                >
                  <User size={16} />
                  Doctor Portal
                </Link>
                <Link 
                  to="/login" 
                  className="inline-flex items-center justify-center px-5 py-2.5 border border-transparent text-sm font-semibold rounded-full text-white bg-brand-dark hover:bg-brand-dark/90 shadow-md transition-all hover:scale-105"
                >
                  Get Started / Login
                </Link>
              </>
            ) : (
              <>
                {/* Logged in Portal Nav Links */}
                {user.role === 'ADMIN' && (
                  <Link to="/admin" className="text-sm font-semibold text-brand-navy hover:text-brand-dark transition-colors">
                    Hospital Admin Dashboard
                  </Link>
                )}
                {user.role === 'DOCTOR' && (
                  <Link to="/doctor" className="text-sm font-semibold text-brand-navy hover:text-brand-dark transition-colors">
                    Doctor Dashboard
                  </Link>
                )}
                {user.role === 'PATIENT' && (
                  <Link to="/patient" className="text-sm font-semibold text-brand-navy hover:text-brand-dark transition-colors">
                    Patient Portal
                  </Link>
                )}

                {/* Notifications Center */}
                <div className="relative">
                  <button 
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="p-2 rounded-full text-brand-navy hover:bg-slate-50 transition-colors relative"
                  >
                    <Bell size={20} />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/2 bg-red-500 rounded-full">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {/* Dropdown Drawer */}
                  {showNotifications && (
                    <div className="origin-top-right absolute right-0 mt-2 w-80 rounded-2xl shadow-premium bg-white ring-1 ring-black ring-opacity-5 focus:outline-none overflow-hidden z-50 border border-slate-100">
                      <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                        <span className="font-bold text-sm text-brand-navy">Notifications</span>
                        {unreadCount > 0 && (
                          <button onClick={markAllRead} className="text-xs font-semibold text-brand-dark hover:underline">
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                        {notifications.length === 0 ? (
                          <div className="p-4 text-center text-xs text-brand-gray">No notifications yet.</div>
                        ) : (
                          notifications.map((notif) => (
                            <div 
                              key={notif.id} 
                              className={`p-4 hover:bg-slate-50 transition-colors text-xs ${!notif.is_read ? 'bg-brand-light/50 font-medium' : ''}`}
                            >
                              <div className="flex justify-between items-start gap-2">
                                <div>
                                  <p className="text-slate-700 leading-normal">{notif.message}</p>
                                  {notif.type === 'FAMILY_REQUEST' && !notif.is_read && (
                                    <div className="flex gap-2 mt-2">
                                      <button 
                                        onClick={() => handleFamilyRequestAction(notif.id, notif.reference_id, 'ACCEPT')}
                                        className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] shadow-sm transition-all"
                                      >
                                        Accept
                                      </button>
                                      <button 
                                        onClick={() => handleFamilyRequestAction(notif.id, notif.reference_id, 'REJECT')}
                                        className="px-2 py-1 rounded bg-red-50 hover:bg-red-100 text-red-600 font-bold text-[10px] shadow-sm transition-all"
                                      >
                                        Decline
                                      </button>
                                    </div>
                                  )}
                                </div>
                                {!notif.is_read && notif.type !== 'FAMILY_REQUEST' && (
                                  <button 
                                    onClick={() => markRead(notif.id)}
                                    className="p-1 text-brand-dark hover:bg-white rounded border border-slate-200"
                                    title="Mark as read"
                                  >
                                    <Check size={10} />
                                  </button>
                                )}
                              </div>
                              <span className="text-[10px] text-brand-gray block mt-1.5 font-normal">
                                {new Date(notif.created_at).toLocaleDateString()} at {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Profile Widget */}
                <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
                  <div className="flex flex-col text-right">
                    <span className="text-sm font-bold text-brand-navy max-w-[120px] truncate">
                      {user.role === 'ADMIN' ? 'Hospital Admin' : user.profile?.full_name}
                    </span>
                    <span className="text-[10px] font-semibold text-brand-dark uppercase tracking-wider">
                      {user.role === 'ADMIN' ? 'Hospital Admin' : user.role}
                    </span>
                  </div>
                  <button 
                    onClick={handleLogout}
                    className="p-2.5 rounded-full bg-slate-50 text-brand-navy hover:text-red-600 hover:bg-red-50 transition-all"
                    title="Logout"
                  >
                    <LogOut size={18} />
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center">
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-brand-navy hover:bg-slate-50 transition-colors"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-slate-100 py-4 px-6 space-y-4 shadow-lg">
          {!user ? (
            <div className="flex flex-col space-y-3">
              <Link 
                to="/login?portal=admin" 
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm font-semibold text-brand-navy py-2 flex items-center gap-2"
              >
                <Activity size={16} />
                Hospital Admin
              </Link>
              <Link 
                to="/login?portal=doctor" 
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm font-semibold text-brand-navy py-2 flex items-center gap-2"
              >
                <User size={16} />
                Doctor Portal
              </Link>
              <Link 
                to="/login" 
                onClick={() => setMobileMenuOpen(false)}
                className="block text-center py-2.5 rounded-full text-white bg-brand-dark font-semibold text-sm shadow-md"
              >
                Get Started / Login
              </Link>
            </div>
          ) : (
            <div className="flex flex-col space-y-3">
              {user.role === 'ADMIN' && (
                <Link to="/admin" onClick={() => setMobileMenuOpen(false)} className="text-sm font-semibold text-brand-navy py-2 block">
                  Hospital Admin Dashboard
                </Link>
              )}
              {user.role === 'DOCTOR' && (
                <Link to="/doctor" onClick={() => setMobileMenuOpen(false)} className="text-sm font-semibold text-brand-navy py-2 block">
                  Doctor Dashboard
                </Link>
              )}
              {user.role === 'PATIENT' && (
                <Link to="/patient" onClick={() => setMobileMenuOpen(false)} className="text-sm font-semibold text-brand-navy py-2 block">
                  Patient Dashboard
                </Link>
              )}
              <button 
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="text-left text-sm font-semibold text-red-600 py-2 flex items-center gap-2"
              >
                <LogOut size={16} />
                Logout
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export default Header;
