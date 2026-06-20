
'use client';

import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc, useAuth } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Search, ShieldCheck, UserCog, UserMinus, UserPlus, 
  Loader2, AlertTriangle, Power, PowerOff, Trash2, 
  ShieldAlert, User as UserIcon, KeyRound, Mail
} from 'lucide-react';
import { collection, doc, updateDoc, deleteDoc, writeBatch, query, where, getDocs } from 'firebase/firestore';
import { sendPasswordResetEmail } from 'firebase/auth';
import { User, Role, UserStatus } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

export default function AdminsPage() {
  const { user: authUser, loading: authLoading } = useUser();
  const auth = useAuth();
  const db = useFirestore();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const profileRef = useMemoFirebase(() => {
    if (!db || !authUser) return null;
    return doc(db, 'users', authUser.uid);
  }, [db, authUser]);
  const { data: profile, loading: profileLoading } = useDoc<User>(profileRef);

  const isPrimaryAdmin = profile?.role === 'PRIMARY_ADMIN';

  const usersQuery = useMemoFirebase(() => {
    if (!db || !isPrimaryAdmin || profileLoading || !profile) return null;
    return collection(db, 'users');
  }, [db, isPrimaryAdmin, profileLoading, profile]);
  
  const { data: users, loading: usersLoading } = useCollection<User>(usersQuery);

  const handleUpdateStatus = (userId: string, currentStatus: UserStatus) => {
    if (!db || !isPrimaryAdmin) return;
    const nextStatus: UserStatus = currentStatus === 'Inactive' ? 'Active' : 'Inactive';
    
    setUpdatingId(userId);
    const userRef = doc(db, 'users', userId);
    
    updateDoc(userRef, { status: nextStatus })
      .then(() => {
        toast({ title: "Status Updated", description: `Account ${nextStatus === 'Active' ? 'reactivated' : 'deactivated'}.` });
      })
      .catch((err) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: userRef.path,
          operation: 'update',
          requestResourceData: { status: nextStatus }
        }));
      })
      .finally(() => setUpdatingId(null));
  };

  const handleUpdateRole = (userId: string, targetRole: Role) => {
    if (!db || !isPrimaryAdmin) return;
    setUpdatingId(userId);
    const userRef = doc(db, 'users', userId);
    
    updateDoc(userRef, { role: targetRole })
      .then(() => {
        toast({ title: "Role Updated", description: `User role changed to ${targetRole.replace('_', ' ')}.` });
      })
      .catch((err) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: userRef.path,
          operation: 'update',
          requestResourceData: { role: targetRole }
        }));
      })
      .finally(() => setUpdatingId(null));
  };

  const handleTriggerReset = async (email: string) => {
    if (!auth || !isPrimaryAdmin) return;
    setUpdatingId(email);
    try {
      await sendPasswordResetEmail(auth, email);
      toast({ 
        title: "Reset Authorized", 
        description: `Recovery dispatch sent to ${email}.` 
      });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Dispatch Failed", description: "Identity email could not be reached." });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteUser = async (userId: string, targetRole: Role) => {
    if (!db || !isPrimaryAdmin) return;
    if (userId === authUser?.uid) {
      toast({ variant: "destructive", title: "Operation Denied", description: "You cannot delete your own Primary Admin account." });
      return;
    }

    setUpdatingId(userId);
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', userId));
      if (targetRole === 'STUDENT') {
        batch.delete(doc(db, 'students', userId));
      } else if (targetRole === 'PARENT') {
        batch.delete(doc(db, 'parents', userId));
      }
      await batch.commit();
      toast({ title: "User Removed", description: "Records purged successfully." });
    } catch (err: any) {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: `/users/${userId}`,
        operation: 'delete'
      }));
    } finally {
      setUpdatingId(null);
    }
  };

  if (authLoading || profileLoading) return <div className="flex items-center justify-center h-screen"><Loader2 className="animate-spin" /></div>;

  if (!isPrimaryAdmin) {
    return (
      <DashboardLayout user={profile as User || { role: 'STUDENT' }}>
        <Alert variant="destructive" className="max-w-2xl mx-auto mt-10">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Access Restricted</AlertTitle>
          <AlertDescription>
            Only the Primary Administrator can manage system roles and accounts.
          </AlertDescription>
        </Alert>
      </DashboardLayout>
    );
  }

  const filteredUsers = (users || []).filter(u => 
    u.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <DashboardLayout user={profile as User}>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-primary tracking-tight italic uppercase">Account Control</h1>
            <p className="text-muted-foreground font-black uppercase text-[10px] tracking-widest">Administrative Registry Oversight</p>
          </div>
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <Input 
              placeholder="Filter identity registry..." 
              className="pl-10 h-11 bg-white/5 border-white/10 rounded-xl focus-visible:ring-primary text-white font-bold" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <Card className="border-white/5 bg-zinc-950/40 rounded-3xl overflow-hidden backdrop-blur-xl">
          <CardContent className="p-0">
            {usersLoading ? (
              <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={40} /></div>
            ) : (
              <div className="divide-y divide-white/5">
                {filteredUsers.map((u) => (
                  <div key={u.id} className="flex flex-col lg:flex-row lg:items-center justify-between p-6 gap-6 hover:bg-white/5 transition-all">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-primary/5 flex items-center justify-center text-primary border border-primary/10 relative">
                        {u.avatar ? (
                          <img src={u.avatar} className="w-full h-full object-cover rounded-2xl" alt="" />
                        ) : (
                          <UserIcon size={28} />
                        )}
                        {u.status === 'Inactive' && (
                          <div className="absolute -top-1 -right-1 w-4 h-4 bg-destructive rounded-full border-2 border-zinc-950" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-black text-white uppercase italic text-lg leading-none">{u.name}</p>
                          <Badge variant={u.role === 'PRIMARY_ADMIN' ? 'default' : u.role === 'SUB_ADMIN' ? 'secondary' : 'outline'} className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-lg">
                            {u.role?.replace('_', ' ')}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground font-bold tracking-tight opacity-70">{u.email}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {u.id !== authUser?.uid ? (
                        <>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button 
                                size="sm" 
                                variant="outline" 
                                className="h-10 bg-white/5 border-white/10 rounded-xl font-black uppercase text-[10px] tracking-widest gap-2 text-white"
                                disabled={updatingId === u.id || updatingId === u.email}
                              >
                                <KeyRound size={14} className="text-primary" />
                                Reset Code
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="bg-zinc-950 border-white/10 rounded-3xl text-white">
                              <AlertDialogHeader>
                                <AlertDialogTitle className="text-xl font-black uppercase italic tracking-tight">Authorize Recovery?</AlertDialogTitle>
                                <AlertDialogDescription className="text-muted-foreground font-bold uppercase text-[10px] tracking-widest mt-2">
                                  This will dispatch a secure reset link to <strong>{u.email}</strong>.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel className="bg-white/5 border-none text-white rounded-xl font-black uppercase text-[10px]">Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleTriggerReset(u.email)} className="bg-primary hover:bg-primary/90 rounded-xl font-black uppercase text-[10px] text-white">Confirm Dispatch</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>

                          <Button 
                            size="sm" 
                            variant={u.status === 'Inactive' ? 'default' : 'outline'} 
                            onClick={() => handleUpdateStatus(u.id, u.status || 'Active')}
                            disabled={updatingId === u.id || updatingId === u.email}
                            className={cn(
                              "h-10 rounded-xl font-black uppercase text-[10px] tracking-widest gap-2",
                              u.status === 'Inactive' ? "bg-primary text-white" : "bg-white/5 border-white/10 text-white"
                            )}
                          >
                            {u.status === 'Inactive' ? <Power size={14} /> : <PowerOff size={14} />}
                            {u.status === 'Inactive' ? 'Activate' : 'Suspend'}
                          </Button>

                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => handleUpdateRole(u.id, u.role === 'SUB_ADMIN' ? 'TEACHER' : 'SUB_ADMIN')}
                            disabled={updatingId === u.id || updatingId === u.email}
                            className="h-10 bg-white/5 border-white/10 rounded-xl font-black uppercase text-[10px] tracking-widest gap-2 text-white"
                          >
                            <ShieldCheck size={14} className="text-primary" />
                            {u.role === 'SUB_ADMIN' ? "De-Promote" : "Promote"}
                          </Button>

                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button size="sm" variant="destructive" disabled={updatingId === u.id || updatingId === u.email} className="h-10 rounded-xl font-black uppercase text-[10px] tracking-widest gap-2">
                                <Trash2 size={14} />
                                Purge
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="bg-zinc-950 border-white/10 rounded-3xl text-white">
                              <AlertDialogHeader>
                                <AlertDialogTitle className="text-xl font-black uppercase italic tracking-tight">Irreversible Purge</AlertDialogTitle>
                                <AlertDialogDescription className="text-muted-foreground font-bold uppercase text-[10px] tracking-widest mt-2">
                                  Permanently erase <strong>{u.name}</strong> from the institutional registry?
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel className="bg-white/5 border-none text-white rounded-xl font-black uppercase text-[10px]">Abort</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteUser(u.id, u.role)} className="bg-primary hover:bg-primary/90 rounded-xl font-black uppercase text-[10px] text-white">Confirm Purge</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </>
                      ) : (
                        <Badge className="bg-green-600 px-4 py-2 font-black uppercase text-[10px] tracking-widest rounded-xl">Current Session</Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
