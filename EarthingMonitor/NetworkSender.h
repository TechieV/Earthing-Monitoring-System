#ifndef NETWORK_SENDER_H
#define NETWORK_SENDER_H

#include <Arduino.h>

// Brings up the network transport (Wi-Fi today; swap to W5500
// Ethernet later by changing NETWORK_MODE in Config.h and the
// transport block at the top of NetworkSender.cpp - nothing else
// in this file, or in the rest of the firmware, needs to change).
void initNetwork();

// Returns true if the transport currently has a live connection.
bool isNetworkConnected();

// Encrypts `jsonPayload` with AES-256-CBC, Base64-encodes it, wraps
// it as {"encrypted_payload": "<base64>"}, and POSTs it to the
// configured backend endpoint. Returns true on HTTP 2xx.
bool sendEncryptedPayload(const String& jsonPayload);

#endif // NETWORK_SENDER_H
