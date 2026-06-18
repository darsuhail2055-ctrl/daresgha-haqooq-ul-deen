
'use client';

import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Search, ShieldCheck, UserCog, UserMinus, UserPlus, 
  Loader2, AlertTriangle, Power, PowerOff, Trash2, 
  ShieldAlert, User as UserIcon
} from 'lucide-react';
import { collection, doc, updateDoc, deleteDoc, writeBatch, query, where, getDocs } from 'firebase/firestore';
import { User, Role, UserStatus } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

export default function AdminsPage() {
  const { user: authUser, loading: authLoading } = useUser();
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
    if (!db || !isPrimaryAdmin) return null;
    return collection(db, 'users');
  }, [db, isPrimaryAdmin]);
  const { data: users, loading: usersLoading } = useCollection<User>(usersQuery);

  const handleUpdateStatus = (userId: string, currentStatus: UserStatus) => {
    if (!db || !isPrimaryAdmin) return;
    const nextStatus: UserStatus = currentStatus === 'Inactive' ? 'Active' : 'Inactive';
    
    setUpdatingId(userId);
    const userRef = doc(db, 'users', userId);
    
    updateDoc(userRef, { status: nextStatus })
      .then(() => {
        toast({ title: "Status Updated", description: `Account ${nextStatus === 'Active' ? 'reactivated' : 'deactivated'}.` });
        console.log(`User ${userId} status changed to ${nextStatus} by ${profile?.email}`);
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

  const handleDeleteUser = async (userId: string, targetRole: Role) => {
    if (!db || !isPrimaryAdmin) return;
    if (userId === authUser?.uid) {
      toast({ variant: "destructive", title: "Operation Denied", description: "You cannot delete your own Primary Admin account." });
      return;
    }

    setUpdatingId(userId);
    try {
      const batch = writeBatch(db);
      
      // 1. Delete main user profile
      batch.delete(doc(db, 'users', userId));
      
      // 2. Handle role-specific data cleanup
      if (targetRole === 'STUDENT') {
        batch.delete(doc(db, 'students', userId));
        // Find attendance records for this student and delete them
        const attQuery = query(collection(db, 'attendance'), where('studentId', '==', userId));
        const attDocs = await getDocs(attQuery);
        attDocs.forEach(d => batch.delete(d.ref));
      } else if (targetRole === 'PARENT') {
        batch.delete(doc(db, 'parents', userId));
        // Find students linked to this parent and unlink them
        const studentQuery = query(collection(db, 'students'), where('parentId', '==', userId));
        const studentDocs = await getDocs(studentQuery);
        studentDocs.forEach(d => batch.update(d.ref, { parentId: null }));
      }

      await batch.commit();
      toast({ title: "User Removed", description: "All records for this user have been purged." });
      console.log(`User ${userId} deleted by Primary Admin ${profile?.email}`);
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
        <div>
          <h1 className="text-3xl font-extrabold text-primary tracking-tight">System Account Management</h1>
          <p className="text-muted-foreground">Deactivate, Promote, or Purge system users with high-level authority.</p>
        </div>

        <Card className="border-none shadow-sm overflow-hidden">
          <CardHeader className="bg-muted/10 border-b">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <CardTitle className="text-lg">User Registry</CardTitle>
              <div className="relative max-w-sm w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                <Input 
                  placeholder="Search by name or email..." 
                  className="pl-10 h-10 border-primary/20" 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {usersLoading ? (
              <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={40} /></div>
            ) : (
              <div className="divide-y divide-border">
                {filteredUsers.map((u) => (
                  <div key={u.id} className="flex flex-col lg:flex-row lg:items-center justify-between p-6 gap-6 hover:bg-muted/5 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-primary/5 flex items-center justify-center text-primary border border-primary/10">
                        {u.avatar ? (
                          <img src={u.avatar} className="w-full h-full object-cover rounded-2xl" alt="" />
                        ) : (
                          <UserIcon size={24} />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-bold text-lg leading-none">{u.name}</p>
                          <Badge variant={u.role === 'PRIMARY_ADMIN' ? 'default' : u.role === 'SUB_ADMIN' ? 'secondary' : 'outline'}>
                            {u.role?.replace('_', ' ')}
                          </Badge>
                          {u.status === 'Inactive' && (
                            <Badge variant="destructive" className="h-5 px-1.5 text-[9px]">SUSPENDED</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground font-medium">{u.email}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {u.id !== authUser?.uid ? (
                        <>
                          {/* Deactivate/Activate */}
                          <Button 
                            size="sm" 
                            variant={u.status === 'Inactive' ? 'default' : 'outline'} 
                            onClick={() => handleUpdateStatus(u.id, u.status || 'Active')}
                            disabled={updatingId === u.id}
                            className="gap-2 font-bold"
                          >
                            {u.status === 'Inactive' ? <Power size={14} /> : <PowerOff size={14} />}
                            {u.status === 'Inactive' ? 'Reactivate' : 'Deactivate'}
                          </Button>

                          {/* Role Promotion */}
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => handleUpdateRole(u.id, u.role === 'SUB_ADMIN' ? 'TEACHER' : 'SUB_ADMIN')}
                            disabled={updatingId === u.id}
                            className="gap-2"
                          >
                            <ShieldCheck size={14} />
                            {u.role === 'SUB_ADMIN' ? "Staff" : "Promote"}
                          </Button>

                          {/* Purge Deletion */}
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button size="sm" variant="destructive" disabled={updatingId === u.id} className="gap-2">
                                <Trash2 size={14} />
                                Purge
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Irreversible Deletion</AlertDialogTitle>
                                <AlertDialogDescription>
                                  You are about to permanently delete <strong>{u.name}</strong> ({u.role}). 
                                  All associated attendance, profiles, and links will be destroyed. This cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteUser(u.id, u.role)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                  Confirm Purge
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </>
                      ) : (
                        <Badge className="bg-green-600 px-3 py-1 font-bold">CURRENT SESSION</Badge>
                      )}
                    </div>
                  </div>
                ))}
                {filteredUsers.length === 0 && (
                  <div className="py-20 text-center text-muted-foreground italic">
                    No matching users found in the system registry.
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
