const openPaymentWindow = () => {
    const paymentWindow = window.open("about:blank", "_blank");
    if (!paymentWindow) return null;

    paymentWindow.opener = null;
    paymentWindow.document.open();
    paymentWindow.document.write(`<!doctype html>
        <html lang="en">
            <head>
                <meta charset="UTF-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                <title>Preparing secure payment</title>
                <style>
                    * { box-sizing: border-box; }
                    body {
                        min-height: 100vh;
                        margin: 0;
                        display: grid;
                        place-items: center;
                        padding: 24px;
                        background: #f9fafb;
                        color: #1f2937;
                        font-family: Arial, sans-serif;
                        text-align: center;
                    }
                    main {
                        width: min(100%, 380px);
                        padding: 36px 28px;
                        border: 1px solid #e5e7eb;
                        border-radius: 16px;
                        background: #fff;
                        box-shadow: 0 8px 24px rgba(15, 23, 42, .08);
                    }
                    .spinner {
                        width: 42px;
                        height: 42px;
                        margin: 0 auto 20px;
                        border: 3px solid #dcebed;
                        border-top-color: #01788e;
                        border-radius: 50%;
                        animation: spin .8s linear infinite;
                    }
                    h1 { margin: 0; font-size: 18px; }
                    p { margin: 9px 0 0; color: #6b7280; font-size: 14px; line-height: 1.5; }
                    .secure { margin-top: 20px; color: #01788e; font-size: 12px; font-weight: 600; }
                    @keyframes spin { to { transform: rotate(360deg); } }
                    @media (prefers-reduced-motion: reduce) {
                        .spinner { animation-duration: 2s; }
                    }
                </style>
            </head>
            <body>
                <main role="status" aria-live="polite">
                    <div class="spinner" aria-hidden="true"></div>
                    <h1>Preparing your secure payment</h1>
                    <p>Connecting to Ziina. This should only take a moment.</p>
                    <div class="secure">Secure payment by Ziina</div>
                </main>
            </body>
        </html>`);
    paymentWindow.document.close();

    return paymentWindow;
};

export default openPaymentWindow;
