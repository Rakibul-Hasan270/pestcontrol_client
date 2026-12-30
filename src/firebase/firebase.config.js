import { initializeApp } from "firebase/app";

const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);

export const getFirebaseAuth = async () => {
    const { getAuth } = await import("firebase/auth");
    return getAuth(app);
};



// 2nd
// import { initializeApp } from "firebase/app";
// import { getAuth } from "firebase/auth";

// const firebaseConfig = {
//     apiKey: "AIzaSyC2SganBP8xvDwx_wfyUFZs6_3SlG-D-WI",
//     authDomain: "service-market-8c5d2.firebaseapp.com",
//     projectId: "service-market-8c5d2",
//     storageBucket: "service-market-8c5d2.firebasestorage.app",
//     messagingSenderId: "48340897976",
//     appId: "1:48340897976:web:2d4ec2c1809aad1a67a44d"
// };

// const app = initializeApp(firebaseConfig);
// const auth = getAuth(app);
// export default auth;


// 1st
// import { initializeApp } from "firebase/app";

// const firebaseConfig = {
// apiKey: "AIzaSyC2SganBP8xvDwx_wfyUFZs6_3SlG-D-WI",
// authDomain: "service-market-8c5d2.firebaseapp.com",
// projectId: "service-market-8c5d2",
// storageBucket: "service-market-8c5d2.firebasestorage.app",
// messagingSenderId: "48340897976",
// appId: "1:48340897976:web:2d4ec2c1809aad1a67a44d"
// };

// const app = initializeApp(firebaseConfig);
// export default app;