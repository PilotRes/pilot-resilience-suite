// Public settings of the hub. This file is readable by anyone.
// clerkPublishableKey: the Clerk key that starts with pk_test_ or pk_live_. It is public by design.
// Never put a Secret key (sk_...) here.
// While it is empty, the hub works without sign-in.
// returnTo: addresses the sign-in page (login.html) may send people back to, besides this hub.
window.PR_CONFIG={
  clerkPublishableKey:'',
  returnTo:[
    'https://pilot-resilience-api.onrender.com',
    'https://pilot-resilience-bia.onrender.com',
    'https://pilot-resilience-tia.onrender.com',
    'https://pilot-resilience-aia.onrender.com',
    'https://pilot-resilience-governance.onrender.com',
    'https://pilot-resilience-drp.onrender.com',
    'https://pilot-resilience-training.onrender.com',
    'https://pilot-resilience-incidents.onrender.com',
    'https://pilot-resilience-tpr.onrender.com',
    'https://pilot-resilience-exercises.onrender.com',
    'https://pilot-resilience-climate.onrender.com'
  ]
};
