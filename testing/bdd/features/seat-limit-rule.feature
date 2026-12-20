# language: en
Feature: A booking holds at most ten seats

  The rule lives in backend/src/utils/seatLimit.js and is used by both paths that
  hold seats. These scenarios exercise the rule itself, with no HTTP layer, no
  database and no seat fixture, so they run anywhere the suite runs (FR-4.7).

  Scenario: Ten seats are within the limit
    Given the seat limit rule
    When a request asks to hold 10 seats
    Then the request is within the limit

  Scenario: Eleven seats are over the limit
    Given the seat limit rule
    When a request asks to hold 11 seats
    Then the request is over the limit
    And the refusal names the ten-seat limit

  Scenario: The boundary is the same for one seat and for a missing array
    Given the seat limit rule
    When a request asks to hold 1 seat
    Then the request is within the limit
    And a request with no seat array is within the limit
