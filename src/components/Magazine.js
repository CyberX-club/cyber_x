import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Container,
  CircularProgress,
  Alert,
} from "@mui/material";
import { PageFlip } from "page-flip";
import StarryBackground from "../StarryBackground";

const PAGE_COUNT = 36;
const BOOK_SIZE = { width: 595, height: 842 };
const PAGES_BASE_URL = `${process.env.PUBLIC_URL || ""}/cipher-26`;

const getPageUrl = (pageIndex) =>
  `${PAGES_BASE_URL}/page-${String(pageIndex + 1).padStart(2, "0")}.webp`;

const Magazine = () => {
  const bookRef = useRef(null);
  const pageFlipRef = useRef(null);
  const loadedPagesRef = useRef(new Set());
  const loadingPagesRef = useRef(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPage = useCallback((pageIndex) => {
    if (loadedPagesRef.current.has(pageIndex) || !bookRef.current) {
      return;
    }

    const pageElement = bookRef.current.querySelector(
      `[data-page-index="${pageIndex}"]`
    );
    if (!pageElement) {
      return;
    }

    const img = pageElement.querySelector("img");
    const placeholder = pageElement.querySelector("[data-role='placeholder']");
    if (!img || loadingPagesRef.current.has(pageIndex)) {
      return;
    }

    const src = img.getAttribute("data-src");
    if (!src) {
      return;
    }

    loadingPagesRef.current.add(pageIndex);

    const handleLoad = () => {
      loadingPagesRef.current.delete(pageIndex);
      loadedPagesRef.current.add(pageIndex);
      if (placeholder) {
        placeholder.setAttribute("data-loaded", "true");
        placeholder.style.display = "none";
      }
      img.style.opacity = "1";
    };

    const handleError = () => {
      loadingPagesRef.current.delete(pageIndex);
      img.removeAttribute("src");
      if (placeholder) {
        placeholder.textContent = `Failed to load page ${pageIndex + 1}.`;
      }
    };

    img.addEventListener("load", handleLoad, { once: true });
    img.addEventListener("error", handleError, { once: true });
    img.src = src;

    if (img.complete && img.naturalWidth > 0) {
      img.removeEventListener("load", handleLoad);
      img.removeEventListener("error", handleError);
      handleLoad();
    }
  }, []);

  const loadPageRange = useCallback(
    (pageIndex) => {
      // Load previous page, current spread, and next spread ahead for smooth flipping
      const indexes = [
        pageIndex - 1,
        pageIndex,
        pageIndex + 1,
        pageIndex + 2,
        pageIndex + 3,
      ].filter((index) => index >= 0 && index < PAGE_COUNT);

      indexes.forEach(loadPage);
    },
    [loadPage]
  );

  useEffect(() => {
    let isCancelled = false;

    const preloadCover = () => {
      setLoading(true);
      setError("");

      const cover = new Image();
      cover.onload = () => {
        if (!isCancelled) {
          setLoading(false);
        }
      };
      cover.onerror = () => {
        if (!isCancelled) {
          setError("Failed to load the magazine cover.");
          setLoading(false);
        }
      };
      cover.src = getPageUrl(0);
    };

    preloadCover();

    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!bookRef.current || loading || error) {
      return undefined;
    }

    const initHandle = requestAnimationFrame(() => {
      if (!bookRef.current) {
        return;
      }

      const pageElements = Array.from(
        bookRef.current.querySelectorAll(".page")
      );

      if (pageElements.length === 0) {
        return;
      }

      if (pageFlipRef.current) {
        pageFlipRef.current.destroy();
        pageFlipRef.current = null;
      }

      const pageFlip = new PageFlip(bookRef.current, {
        width: BOOK_SIZE.width,
        height: BOOK_SIZE.height,
        size: "stretch",
        minWidth: 250,
        maxWidth: 1400,
        minHeight: 350,
        maxHeight: 2200,
        drawShadow: true,
        flippingTime: 900,
        usePortrait: true,
        autoSize: true,
        maxShadowOpacity: 0.45,
        showCover: true,
        mobileScrollSupport: false,
        swipeDistance: 20,
        clickEventForward: true,
        useMouseEvents: true,
        disableFlipByClick: false,
      });

      const handleInit = (event) => {
        loadPageRange(event.data.page);
      };

      const handleFlip = (event) => {
        loadPageRange(event.data);
      };

      pageFlip.on("init", handleInit);
      pageFlip.on("flip", handleFlip);
      pageFlip.loadFromHTML(pageElements);
      pageFlipRef.current = pageFlip;

      loadPageRange(0);
    });

    return () => {
      cancelAnimationFrame(initHandle);
      if (pageFlipRef.current) {
        pageFlipRef.current.destroy();
        pageFlipRef.current = null;
      }
    };
  }, [loading, error, loadPageRange]);

  const pages = useMemo(
    () => Array.from({ length: PAGE_COUNT }, (_, index) => index),
    []
  );

  return (
    <Box
      sx={{
        position: "relative",
        minHeight: "100vh",
        overflow: "hidden",
        backgroundColor: "#03030f",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <StarryBackground />
      <Container
        maxWidth="xl"
        sx={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          width: "100%",
          py: { xs: 8, md: 4 },
        }}
      >
        {loading && (
          <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
            <CircularProgress />
          </Box>
        )}

        {error && !loading && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        <Box
          ref={bookRef}
          sx={{
            width: "100%",
            maxWidth: { xs: "100%", md: "1280px" },
            height: { xs: "65vh", md: "calc(100vh - 160px)" },
            maxHeight: { xs: "none", md: "850px" },
            mx: "auto",
            display: loading || error ? "none" : "block",
          }}
        >
          {pages.map((pageIndex) => (
            <Box
              key={pageIndex}
              className="page"
              data-page-index={pageIndex}
              data-density={
                pageIndex === 0 || pageIndex === pages.length - 1
                  ? "hard"
                  : "soft"
              }
              sx={{
                position: "relative",
                backgroundColor: "#111827",
                backgroundImage:
                  "linear-gradient(180deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02))",
                display: "flex",
                alignItems: "stretch",
                justifyContent: "stretch",
                width: "100%",
                height: "100%",
                overflow: "hidden",
              }}
            >
              <Box
                data-role="placeholder"
                sx={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "rgba(255,255,255,0.7)",
                  fontFamily: "Space Mono",
                  fontSize: "0.85rem",
                  letterSpacing: 1,
                  background:
                    "linear-gradient(135deg, rgba(0, 184, 255, 0.14), rgba(0, 0, 0, 0))",
                  pointerEvents: "none",
                }}
              >
                Loading page {pageIndex + 1}...
              </Box>
              <Box
                component="img"
                data-src={getPageUrl(pageIndex)}
                alt={`Cipher'26 magazine page ${pageIndex + 1}`}
                decoding="async"
                draggable={false}
                sx={{
                  width: "100%",
                  height: "100%",
                  objectFit: "contain",
                  display: "block",
                  opacity: 0,
                  transition: "opacity 0.2s ease",
                  userSelect: "none",
                  pointerEvents: "none",
                }}
              />
            </Box>
          ))}
        </Box>
      </Container>
    </Box>
  );
};

export default Magazine;
