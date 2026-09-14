import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getFirestore, doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const firebaseConfig = { apiKey: "AIzaSyAgxhdhb2DXtcfsq6EfTyme8ulavl9bB0I", authDomain: "tsxx-1f467.firebaseapp.com", projectId: "tsxx-1f467", storageBucket: "tsxx-1f467.firebasestorage.app", messagingSenderId: "1060122942563", appId: "1:1060122942563:web:003d111db56333d545ac56", measurementId: "G-6KERNYV6MT" };
const GOD_ADMIN_UID = "pJHXvt6VTYVFRlAgxAcZugD3QyG2";
const GOD_ADMIN_EMAIL = "admin@tsx.xyz";
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const formData = (form) => Object.fromEntries(new FormData(form).entries());
const message = (text, isError=false) => { let el=document.querySelector('[data-firebase-message]'); if(!el){el=document.createElement('p');el.dataset.firebaseMessage='';el.style.cssText='margin:12px 0;padding:10px 12px;border-radius:10px;background:#f6f3ee;color:#191919';document.querySelector('form')?.prepend(el)} el.textContent=text;el.style.color=isError?'#b3132b':'#156b3a'; };
async function provisionUser(user, profile={}) { await setDoc(doc(db,'users',user.uid), { uid:user.uid, email:user.email||'', username:profile.username||'', phone:profile.phone||'', gender:profile.gender||'', country:profile.country||'', role:'user', status:'active', kycStatus:'pending', createdAt:serverTimestamp(), updatedAt:serverTimestamp() }, {merge:true}); }
async function bootstrapGodAdmin(user) { if (user.uid !== GOD_ADMIN_UID || user.email?.toLowerCase() !== GOD_ADMIN_EMAIL) return false; await setDoc(doc(db,'admins',GOD_ADMIN_UID), { uid:GOD_ADMIN_UID, email:GOD_ADMIN_EMAIL, role:'god_admin', active:true, permissions:['*'], firstName:'God', lastName:'Admin', createdAt:serverTimestamp(), updatedAt:serverTimestamp() }, {merge:true}); await setDoc(doc(db,'users',GOD_ADMIN_UID), { uid:GOD_ADMIN_UID, email:GOD_ADMIN_EMAIL, role:'god_admin', status:'active', kycStatus:'approved', updatedAt:serverTimestamp() }, {merge:true}); return true; }
const loginForm=document.querySelector('form[action*="/login"]');
 if(loginForm){ loginForm.addEventListener('submit', async (e)=>{ e.preventDefault(); const submit=loginForm.querySelector('[type="submit"]'); if(submit) { submit.disabled=true; submit.dataset.originalText=submit.textContent; submit.textContent='Signing in…'; } const data=formData(loginForm); try { const credential=await signInWithEmailAndPassword(auth,data.email.trim(),data.password); const isGod=credential.user.uid===GOD_ADMIN_UID && credential.user.email?.toLowerCase()===GOD_ADMIN_EMAIL; try { if(isGod) await bootstrapGodAdmin(credential.user); else await provisionUser(credential.user); } catch(seedError) { console.warn('Profile bootstrap deferred:', seedError.code || seedError.message); } window.location.href=isGod?'admin.html':'dashboard.html'; } catch(err){ if(submit) { submit.disabled=false; submit.textContent=submit.dataset.originalText || 'Sign In'; } message(err.code==='auth/invalid-credential'?'Invalid email or password.':err.message,true); } }); }
const registerForm=document.querySelector('form[action*="/register"]');
if(registerForm){ registerForm.addEventListener('submit', async (e)=>{ e.preventDefault(); const data=formData(registerForm); if(data.password!==data.password_confirmation){message('Passwords do not match.',true);return;} try { const credential=await createUserWithEmailAndPassword(auth,data.email.trim(),data.password); await updateProfile(credential.user,{displayName:data.username||''}); await provisionUser(credential.user,data); window.location.href='dashboard.html'; } catch(err){ message(err.message,true); } }); }
 onAuthStateChanged(auth, async (user)=>{ if(user && user.uid===GOD_ADMIN_UID && user.email?.toLowerCase()===GOD_ADMIN_EMAIL){ try { await bootstrapGodAdmin(user); } catch(err){ console.warn('God Admin bootstrap pending rules deployment',err.code); } } });
 if (location.pathname.endsWith('/admin.html') || location.pathname === '/admin.html') {
   let adminAuthResolved = false;
   onAuthStateChanged(auth, (user) => {
     if (adminAuthResolved) return;
     adminAuthResolved = true;
     const allowed = user && user.uid === GOD_ADMIN_UID && user.email?.toLowerCase() === GOD_ADMIN_EMAIL;
     if (!allowed) {
       message('God Admin authentication required. Redirecting to login.', true);
       setTimeout(() => { location.href = 'Login.html'; }, 900);
     }
   });
 }
window.TeslaBrokerAuth={auth,db,GOD_ADMIN_UID};
