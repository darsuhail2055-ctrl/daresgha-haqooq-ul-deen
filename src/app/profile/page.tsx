
'use client';

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { UserCircle, Mail, Shield, Save, Loader2, Image as ImageIcon } from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { User, Gender, Role } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useState, useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

const getDefaultAvatar = (role: Role, gender?: string | null) => {
  if (role === 'STUDENT') {
    return gender === 'Female' 
      ? 'https://picsum.photos/seed/student-girl-hq/200/200' 
      : 'https://picsum.photos/seed/student-boy-hq/200/200';
  }
  if (role === 'TEACHER') return 'https://picsum.photos/seed/teacher-hq/200/200';
  if (role === 'PARENT') return 'https://picsum.photos/seed/parent-hq/200/200';
  return 'https://picsum.photos/seed/admin-hq/200/200';
};

export default function ProfilePage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  
  const userDocRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);

  const { data: userData, loading } = useDoc<any>(userDocRef);
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: '' as Role,
    avatar: '',
    gender: 'Male' as Gender,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (userData) {
      setFormData({
        name: userData.name || '',
        email: userData.email || '',
        role: (userData.role || 'STUDENT') as Role,
        avatar: userData.avatar || '',
        gender: userData.gender || 'Male',
      });
    } else if (user) {
      setFormData(prev => ({ ...prev, email: user.email || '', role: 'STUDENT' }));
    }
  }, [userData, user]);

  const handleSaveProfile = () => {
    if (!db || !user) return;
    setSaving(true);
    
    const docRef = doc(db, 'users', user.uid);
    const payload = JSON.parse(JSON.stringify({
      ...formData,
      id: user.uid,
    }));

    setDoc(docRef, payload, { merge: true })
      .then(() => {
        toast({ title: "Profile updated", description: "Your account details have been saved." });
      })
      .catch(async (err) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: 'update',
          requestResourceData: payload,
        }));
      })
      .finally(() => setSaving(false));
  };

  const currentAvatar = formData.avatar || getDefaultAvatar(formData.role, formData.gender);

  if (!user) return null;

  return (
    <DashboardLayout user={{ ...formData, id: user.uid } as User}>
      <div className="max-w-2xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-primary">Account Settings</h1>
          <p className="text-muted-foreground">Update your personal profile and visibility across the platform.</p>
        </div>

        <Card className="border-none shadow-sm overflow-hidden">
          <CardHeader className="flex flex-col sm:flex-row items-center gap-6 pb-8 border-b border-border/50 bg-muted/20">
            <div className="relative group">
              <Avatar className="w-24 h-24 border-4 border-white shadow-xl">
                <AvatarImage src={currentAvatar} data-ai-hint="profile picture" />
                <AvatarFallback className="bg-primary/10 text-primary">
                  <UserCircle size={48} />
                </AvatarFallback>
              </Avatar>
            </div>
            <div className="text-center sm:text-left">
              <CardTitle className="text-2xl font-bold">{formData.name || 'User Profile'}</CardTitle>
              <CardDescription className="flex items-center justify-center sm:justify-start gap-2 mt-1">
                <Shield size={14} className="text-primary" /> 
                <span className="font-semibold uppercase tracking-wider text-[10px]">{formData.role?.replace('_', ' ')}</span>
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="pt-8 space-y-6">
            {loading ? (
              <div className="flex flex-col items-center py-8">
                <Loader2 className="animate-spin text-primary mb-2" />
                <p className="text-xs text-muted-foreground italic">Syncing with server...</p>
              </div>
            ) : (
              <>
                <div className="grid gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="name">Display Name</Label>
                    <Input 
                      id="name" 
                      value={formData.name} 
                      onChange={(e) => setFormData({...formData, name: e.target.value})} 
                      placeholder="Your full name"
                      className="border-primary/10"
                    />
                  </div>
                  {formData.role === 'STUDENT' && (
                    <div className="grid gap-2">
                      <Label>Gender</Label>
                      <RadioGroup value={formData.gender as string} onValueChange={(v) => setFormData({...formData, gender: v as Gender})} className="flex gap-4">
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="Male" id="prof-g-boy" />
                          <Label htmlFor="prof-g-boy">Boy</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="Female" id="prof-g-girl" />
                          <Label htmlFor="prof-g-girl">Girl</Label>
                        </div>
                      </RadioGroup>
                    </div>
                  )}
                  <div className="grid gap-2">
                    <Label htmlFor="avatar">Profile Picture URL</Label>
                    <div className="relative">
                      <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                      <Input 
                        id="avatar" 
                        value={formData.avatar} 
                        onChange={(e) => setFormData({...formData, avatar: e.target.value})} 
                        placeholder="https://..."
                        className="pl-10 border-primary/10"
                      />
                    </div>
                    <p className="text-[10px] text-muted-foreground italic">Leave empty to use role-based institutional default.</p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2 opacity-70">
                    <Label htmlFor="email">Email Address</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                      <Input 
                        id="email" 
                        value={formData.email} 
                        disabled 
                        className="pl-10 bg-muted/50 cursor-not-allowed"
                      />
                    </div>
                  </div>
                  <div className="grid gap-2 opacity-70">
                    <Label>Assigned Role</Label>
                    <div className="relative">
                      <Shield className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                      <Input value={formData.role?.replace('_', ' ')} disabled className="pl-10 bg-muted/50 capitalize cursor-not-allowed" />
                    </div>
                  </div>
                </div>
                
                <div className="pt-6 border-t border-border flex justify-end">
                  <Button className="gap-2 font-bold px-8 bg-primary hover:bg-primary/90 text-white" onClick={handleSaveProfile} disabled={saving}>
                    {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                    Apply Changes
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
