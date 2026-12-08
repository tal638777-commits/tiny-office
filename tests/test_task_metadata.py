import sys
sys.path.insert(0, '.')

from backend.request_validation import parseOptionalPositiveId, isValidIsoDate, isValidTime

print("Testing task metadata validation...")

assert parseOptionalPositiveId(1) == 1
assert parseOptionalPositiveId('42') == 42
assert parseOptionalPositiveId(0) is None
assert parseOptionalPositiveId(-1) is None
assert parseOptionalPositiveId('abc') is None
assert parseOptionalPositiveId(None) is None
assert parseOptionalPositiveId('') is None
print("parseOptionalPositiveId tests passed")

assert isValidIsoDate('2024-01-15') == True
assert isValidIsoDate('2024-12-31') == True
assert isValidIsoDate('2024-02-29') == True
assert isValidIsoDate('2024-13-01') == False
assert isValidIsoDate('2024-02-30') == False
assert isValidIsoDate('2023-02-29') == False
assert isValidIsoDate('01-15-2024') == False
assert isValidIsoDate('') == False
print("isValidIsoDate tests passed")

assert isValidTime('09:00') == True
assert isValidTime('23:59') == True
assert isValidTime('00:00') == True
assert isValidTime('24:00') == False
assert isValidTime('12:60') == False
assert isValidTime('9:00') == False
assert isValidTime('') == False
print("isValidTime tests passed")

print("All task metadata tests passed!")