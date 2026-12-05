import Script from "next/script";

const GA4 = process.env.NEXT_PUBLIC_GA4_ID || "";
const PIXEL = process.env.NEXT_PUBLIC_META_PIXEL_ID || "";

// IDs are validated so a malformed env value can never inject script.
const validGa = /^G-[A-Z0-9]{4,20}$/.test(GA4);
const validPixel = /^\d{6,20}$/.test(PIXEL);

/** GA4 and Meta Pixel, loaded after the page is interactive and only when configured. */
export function Analytics() {
  return (
    <>
      {validGa && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA4}`} strategy="afterInteractive" />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA4}',{anonymize_ip:true});`}
          </Script>
        </>
      )}
      {validPixel && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${PIXEL}');fbq('track','PageView');`}
        </Script>
      )}
    </>
  );
}
