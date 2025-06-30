module.exports = {
  // ...

  theme: {
    extend: {
      colors: {
        brand: {
          50: "rgb(250, 245, 255)",
          100: "rgb(243, 232, 255)",
          200: "rgb(233, 213, 255)",
          300: "rgb(216, 180, 254)",
          400: "rgb(192, 132, 252)",
          500: "rgb(168, 85, 247)",
          600: "rgb(147, 51, 234)",
          700: "rgb(126, 34, 206)",
          800: "rgb(107, 33, 168)",
          900: "rgb(88, 28, 135)",
        },
        neutral: {
          0: "rgb(255, 255, 255)",
          50: "rgb(252, 251, 249)",
          100: "rgb(247, 245, 242)",
          200: "rgb(235, 232, 228)",
          300: "rgb(218, 213, 208)",
          400: "rgb(172, 165, 158)",
          500: "rgb(124, 116, 110)",
          600: "rgb(90, 85, 80)",
          700: "rgb(70, 66, 62)",
          800: "rgb(44, 40, 38)",
          900: "rgb(30, 27, 25)",
          950: "rgb(14, 12, 10)",
        },
        error: {
          50: "rgb(254, 242, 242)",
          100: "rgb(254, 226, 226)",
          200: "rgb(254, 202, 202)",
          300: "rgb(252, 165, 165)",
          400: "rgb(248, 113, 113)",
          500: "rgb(239, 68, 68)",
          600: "rgb(220, 38, 38)",
          700: "rgb(185, 28, 28)",
          800: "rgb(153, 27, 27)",
          900: "rgb(127, 29, 29)",
        },
        warning: {
          50: "rgb(255, 251, 235)",
          100: "rgb(254, 243, 199)",
          200: "rgb(253, 230, 138)",
          300: "rgb(252, 211, 77)",
          400: "rgb(251, 191, 36)",
          500: "rgb(245, 158, 11)",
          600: "rgb(217, 119, 6)",
          700: "rgb(180, 83, 9)",
          800: "rgb(146, 64, 14)",
          900: "rgb(120, 53, 15)",
        },
        success: {
          50: "rgb(236, 253, 245)",
          100: "rgb(209, 250, 229)",
          200: "rgb(167, 243, 208)",
          300: "rgb(110, 231, 183)",
          400: "rgb(52, 211, 153)",
          500: "rgb(16, 185, 129)",
          600: "rgb(5, 150, 105)",
          700: "rgb(4, 120, 87)",
          800: "rgb(6, 95, 70)",
          900: "rgb(6, 78, 59)",
        },
        "brand-primary": "rgb(147, 51, 234)",
        "default-font": "rgb(30, 27, 25)",
        "subtext-color": "rgb(124, 116, 110)",
        "neutral-border": "rgb(235, 232, 228)",
        white: "rgb(255, 255, 255)",
        "default-background": "rgb(255, 255, 255)",
      },
      fontSize: {
        caption: [
          "12px",
          {
            lineHeight: "18px",
            fontWeight: "400",
            letterSpacing: "0em",
          },
        ],
        "caption-bold": [
          "12px",
          {
            lineHeight: "18px",
            fontWeight: "600",
            letterSpacing: "0em",
          },
        ],
        body: [
          "15px",
          {
            lineHeight: "22px",
            fontWeight: "400",
            letterSpacing: "0em",
          },
        ],
        "body-bold": [
          "15px",
          {
            lineHeight: "22px",
            fontWeight: "600",
            letterSpacing: "0em",
          },
        ],
        "heading-3": [
          "16px",
          {
            lineHeight: "22px",
            fontWeight: "700",
            letterSpacing: "0em",
          },
        ],
        "heading-2": [
          "20px",
          {
            lineHeight: "26px",
            fontWeight: "700",
            letterSpacing: "0em",
          },
        ],
        "heading-1": [
          "30px",
          {
            lineHeight: "38px",
            fontWeight: "700",
            letterSpacing: "0em",
          },
        ],
        "monospace-body": [
          "14px",
          {
            lineHeight: "22px",
            fontWeight: "400",
            letterSpacing: "0em",
          },
        ],
      },
      fontFamily: {
        caption: '"Source Sans 3"',
        "caption-bold": '"Source Sans 3"',
        body: '"Source Sans 3"',
        "body-bold": '"Source Sans 3"',
        "heading-3": '"Libre Baskerville"',
        "heading-2": '"Libre Baskerville"',
        "heading-1": '"Libre Baskerville"',
        "monospace-body": '"IBM Plex Mono"',
      },
      boxShadow: {
        sm: "0px 1px 2px 0px rgba(0, 0, 0, 0.03)",
        default: "0px 1px 2px 0px rgba(0, 0, 0, 0.03)",
        md: "0px 3px 10px -2px rgba(0, 0, 0, 0.05), 0px 2px 4px -1px rgba(0, 0, 0, 0.04)",
        lg: "0px 6px 20px -4px rgba(0, 0, 0, 0.06), 0px 3px 6px -2px rgba(0, 0, 0, 0.04)",
        overlay:
          "0px 6px 20px -4px rgba(0, 0, 0, 0.06), 0px 3px 6px -2px rgba(0, 0, 0, 0.04)",
      },
      borderRadius: {
        sm: "8px",
        md: "14px",
        DEFAULT: "14px",
        lg: "20px",
        full: "9999px",
      },
      container: {
        padding: {
          DEFAULT: "16px",
          sm: "calc((100vw + 16px - 640px) / 2)",
          md: "calc((100vw + 16px - 768px) / 2)",
          lg: "calc((100vw + 16px - 1024px) / 2)",
          xl: "calc((100vw + 16px - 1280px) / 2)",
          "2xl": "calc((100vw + 16px - 1536px) / 2)",
        },
      },
      spacing: {
        112: "28rem",
        144: "36rem",
        192: "48rem",
        256: "64rem",
        320: "80rem",
      },
      screens: {
        mobile: {
          max: "767px",
        },
      },
    },
  },
};
