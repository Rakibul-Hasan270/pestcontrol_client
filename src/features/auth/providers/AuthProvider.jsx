import { createContext, useEffect, useState } from "react";
import { jwtDecode } from "jwt-decode";
import axios from "axios";
import { getFirebaseAuth } from "@/config/firebase/firebase.config.js";

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext(null);

const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null); 
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem("access-token");
        if (token) {
            try {
                const decoded = jwtDecode(token);
                setUser(decoded)
            } catch {
                localStorage.removeItem("access-token");
            }
        }
        setLoading(false);
    }, []);

    const loadFirebaseAuth = async () => {
        const sdk = await import("firebase/auth");
        return { ...sdk, auth: await getFirebaseAuth() };
    };

    const acceptAppSession = async (firebaseUser, reloadUser) => {
        await reloadUser(firebaseUser);
        const idToken = await firebaseUser.getIdToken(true);
        const response = await axios.post(
            `${import.meta.env.VITE_BACKEND_API_URL}/auth/firebase/session`,
            { idToken },
        );
        const appToken = response.data?.Data?.token;
        if (!appToken) throw new Error("The server did not return an app session");
        localStorage.setItem("access-token", appToken);
        setUser(jwtDecode(appToken));
        return response.data.Data;
    };

    const makeProvider = (providerName, sdk) => {
        switch (providerName) {
            case "google":
                return new sdk.GoogleAuthProvider();
            case "github":
                return new sdk.GithubAuthProvider();
            case "facebook": {
                const provider = new sdk.FacebookAuthProvider();
                provider.addScope("email");
                return provider;
            }
            default:
                throw new Error("Unsupported sign-in provider");
        }
    };

    const addAccountConflictDetails = async (sdk, error) => {
        if (![
            "auth/account-exists-with-different-credential",
            "auth/credential-already-in-use",
        ].includes(error?.code)) {
            return;
        }

        const email = error.customData?.email || error.customData?._tokenResponse?.email;
        if (!email) {
            error.providerLookupErrorCode = "missing-email";
            return;
        }

        error.accountConflictEmail = email;
        try {
            error.existingProviderIds = await sdk.fetchSignInMethodsForEmail(sdk.auth, email);
        } catch (lookupError) {
            error.providerLookupErrorCode = lookupError?.code || "unknown";
        }
    };

    const signInWithProvider = async (providerName) => {
        const sdk = await loadFirebaseAuth();
        let credential;
        try {
            credential = await sdk.signInWithPopup(sdk.auth, makeProvider(providerName, sdk));
        } catch (error) {
            await addAccountConflictDetails(sdk, error);
            throw error;
        }

        try {
            return await acceptAppSession(credential.user, sdk.reload);
        } catch (error) {
            await sdk.signOut(sdk.auth);
            throw error;
        }
    };

    const signInWithEmail = async (email, password) => {
        const sdk = await loadFirebaseAuth();
        const credential = await sdk.signInWithEmailAndPassword(sdk.auth, email, password);
        await sdk.reload(credential.user);
        if (!credential.user.emailVerified) {
            await sdk.sendEmailVerification(credential.user);
            await sdk.signOut(sdk.auth);
            throw new Error("Verify your email using the link we just sent, then sign in again.");
        }
        try {
            return await acceptAppSession(credential.user, sdk.reload);
        } catch (error) {
            await sdk.signOut(sdk.auth);
            throw error;
        }
    };

    const registerWithEmail = async (email, password, displayName) => {
        const sdk = await loadFirebaseAuth();
        const credential = await sdk.createUserWithEmailAndPassword(sdk.auth, email, password);
        try {
            if (displayName.trim()) {
                await sdk.updateProfile(credential.user, { displayName: displayName.trim() });
            }
            await sdk.sendEmailVerification(credential.user);
        } finally {
            await sdk.signOut(sdk.auth);
        }
    };

    const resetEmailPassword = async (email) => {
        const sdk = await loadFirebaseAuth();
        return sdk.sendPasswordResetEmail(sdk.auth, email);
    };

    const linkIdentity = async (idToken) => {
        const appToken = localStorage.getItem("access-token");
        if (!appToken) throw new Error("Sign in to your existing account before linking.");
        await axios.post(
            `${import.meta.env.VITE_BACKEND_API_URL}/auth/firebase/link`,
            { idToken },
            { headers: { authorization: appToken } },
        );
    };

    const linkProvider = async (providerName) => {
        const sdk = await loadFirebaseAuth();
        try {
            const provider = makeProvider(providerName, sdk);
            if (sdk.auth.currentUser) {
                const linkedCredential = await sdk.linkWithPopup(sdk.auth.currentUser, provider);
                await linkIdentity(await linkedCredential.user.getIdToken(true));
                return;
            }

            const credential = await sdk.signInWithPopup(sdk.auth, provider);
            try {
                await linkIdentity(await credential.user.getIdToken(true));
            } finally {
                await sdk.signOut(sdk.auth);
            }
        } catch (error) {
            await addAccountConflictDetails(sdk, error);
            throw error;
        }
    };

    const linkEmailPassword = async (email, password, displayName) => {
        const sdk = await loadFirebaseAuth();
        let account;
        try {
            account = (await sdk.createUserWithEmailAndPassword(sdk.auth, email, password)).user;
            if (displayName.trim()) {
                await sdk.updateProfile(account, { displayName: displayName.trim() });
            }
            await sdk.sendEmailVerification(account);
        } catch (error) {
            if (error.code !== "auth/email-already-in-use") throw error;
            account = (await sdk.signInWithEmailAndPassword(sdk.auth, email, password)).user;
        }

        try {
            await linkIdentity(await account.getIdToken(true));
        } finally {
            await sdk.signOut(sdk.auth);
        }
    };

    const logOut = async () => {
        const sdk = await loadFirebaseAuth();
        await sdk.signOut(sdk.auth);
        localStorage.removeItem("access-token");
        setUser(null);
    };

    const authInfo = {
        user,
        setUser,
        loading,
        logOut,
        signInWithProvider,
        signInWithEmail,
        registerWithEmail,
        resetEmailPassword,
        linkProvider,
        linkEmailPassword,
    };

    return (
        <AuthContext.Provider value={authInfo}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthProvider;