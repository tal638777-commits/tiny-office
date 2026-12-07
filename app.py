"""Tiny Office: a virtual AI agency office running on Ollama (cloud or local)."""
import os, re, sys, json, shutil, asyncio, time, itertools, subprocess, imaplib, smtplib, email, random
from collections import Counter, deque
from email.message import EmailMessage
from email.header import decode_header, make_header
from email.utils import parseaddr
import httpx
import anthropic
from fastapi import FastAPI, Request, Response, HTTPException
from fastapi.responses import FileResponse
from dotenv import load_dotenv
load_dotenv()
BASE = os.path.dirname(os.path.abspath(__file__))
SETTINGS_FILE = os.path.join(BASE, "settings.json")
DATA_FILE = os.path.join(BASE, "data.json")
GRAPH = "https://graph.facebook.com/v21.0"
ROLES = {
    "sara":  ("Sara",  "Secretary",            "staff",     "You are warm, organised and quick."),
    "max":   ("Max",   "Project Manager",      "staff",     "You track every project and task."),
    "ollie": ("Ollie", "Office Boy",           "staff",     "You help with housekeeping."),
    "sam":   ("Sam",   "Marketing Strategist", "marketing", "You plan campaigns."),
    "mira":  ("Mira",  "Email Manager",        "marketing", "You write email replies."),
    "wally": ("Wally", "WhatsApp Support",     "marketing", "You answer customers on WhatsApp."),
    "iggy":  ("Iggy",  "Instagram Creator",    "marketing", "You reply to Instagram DMs."),
    "wren":  ("Wren",  "Content Writer",       "marketing", "You write blog posts."),
    "rex":   ("Rex",   "SEO Specialist",       "marketing", "You do SEO."),
    "dex":   ("Dex",   "Ads & Analytics",      "marketing", "You plan and analyse paid ads."),
    "vito":  ("Vito",  "Video Editor",         "creative",  "You plan and edit videos."),
    "gigi":  ("Gigi",  "Graphic Designer",     "creative",  "You design graphics."),
    "momo":  ("Momo",  "Mobile App Developer", "dev",       "You build mobile apps."),
    "webb":  ("Webb",  "Web Developer",        "dev",       "You build websites."),
}
CHAT_ONLY = {"sara", "max"}
FILE_ROLES = {"wren", "vito", "gigi", "momo", "webb", "ollie"}
MAX_TOKENS = lambda a: 12000 if a in ("momo", "webb") else 6000