#ifndef SENSOR_EARTH_RESISTANCE_H
#define SENSOR_EARTH_RESISTANCE_H

#include <Arduino.h>

// =========================================================
// EARTH RESISTANCE — 3-POLE (FALL-OF-POTENTIAL) METHOD
// =========================================================
// STATUS: hardware not yet finalized. This module is a complete,
// ready-to-wire-up SCAFFOLD. All real measurement logic is commented
// out in the .cpp file. Nothing here runs until:
//   1) ENABLE_EARTH_RESISTANCE is set to 1 in Config.h, AND
//   2) the measurement code in SensorEarthResistance.cpp is
//      uncommented and adapted to your final injection circuit.
//
// Until then, readEarthResistanceOhms() returns the sentinel value
// EARTH_RESISTANCE_NOT_AVAILABLE (-1.0), and the rest of the firmware
// (JSON payload, display, alert logic) is written to treat that
// sentinel as "no reading" without breaking anything — so this file
// can sit here unused indefinitely with zero impact on the rest of
// the system, then be switched on later with no changes needed
// anywhere else except Config.h.
//
// --- Background: how the 3-pole method works ---
// The standard "fall-of-potential" test measures the resistance of an
// earth electrode (E, the rod/plate under test) using two auxiliary
// probes driven into the soil in a straight line away from it:
//   - C (current probe): driven far enough away (commonly 10x the
//     electrode's depth, or per local code) that its resistance area
//     doesn't overlap with E's.
//   - P (potential probe): driven at approximately 62% of the
//     distance between E and C (the "62% rule", valid for a
//     hemispherical resistance model in reasonably uniform soil).
// A known AC test current is injected through the loop E -> soil ->
// C, and the resulting AC voltage is measured between E and P.
// By Ohm's law:  R_earth = V(E-P) / I(E-C)
//
// AC (not DC) is used deliberately to avoid electrolytic polarization
// at the electrodes, and the injection frequency is normally chosen
// away from mains harmonics (e.g. ~94-128Hz, offset from 50/60Hz) so
// stray mains current picked up by the probes doesn't corrupt the
// reading. This typically requires a small signal-generator circuit
// (e.g. a 555 timer or DAC + op-amp driver) plus synchronous
// (phase-sensitive) detection on the return signal - meaningfully
// more analog front-end than the other three sensors in this project,
// which is why it's being deferred rather than guessed at here.
// =========================================================

#define EARTH_RESISTANCE_NOT_AVAILABLE  -1.0f

// Prepares whatever hardware the final circuit needs (test-current
// driver enable pin, ADC input for the sensed voltage, any
// phase-reference input, etc). Safe to call even while the feature is
// disabled - it's a no-op until real pin setup code is uncommented
// below.
void initEarthResistanceSensor();

// Returns the measured earth resistance in Ohms, or
// EARTH_RESISTANCE_NOT_AVAILABLE if the feature is disabled, or if a
// measurement was attempted but failed a validity check (e.g. probe
// wiring fault, injected current too low to measure reliably).
float readEarthResistanceOhms();

#endif // SENSOR_EARTH_RESISTANCE_H
