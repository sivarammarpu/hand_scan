"""Streamlit entry point. Serves the browser app in web, so the hand model runs on the visitor's device."""
from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components

st.set_page_config(page_title="Hand Scan AI", page_icon="✋", layout="wide", initial_sidebar_state="collapsed")
st.markdown(
    """<style>
    header[data-testid="stHeader"], [data-testid="stToolbar"], [data-testid="stDecoration"] {display: none}
    [data-testid="stMainBlockContainer"] {padding: 0; max-width: none}
    iframe[title$="hand_scan_web"] {position: fixed; inset: 0; width: 100vw; height: 100dvh; border: 0; z-index: 10}
    </style>""",
    unsafe_allow_html=True,
)

web_app = components.declare_component("hand_scan_web", path=str(Path(__file__).resolve().parent / "web"))
web_app(key="app")
