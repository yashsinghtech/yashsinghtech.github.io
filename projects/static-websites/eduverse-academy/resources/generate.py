"""Generate the original EDUVERSE sample PDFs using only Python's standard library."""
from pathlib import Path
from textwrap import wrap

OUT = Path(__file__).resolve().parent
PURPLE = "0.376 0.275 0.910"
INK = "0.10 0.09 0.18"
MUTED = "0.32 0.32 0.41"


def escaped(text):
    return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def text(x, y, value, size=11, bold=False, color=INK):
    font = "F2" if bold else "F1"
    return f"BT /{font} {size} Tf {color} rg 1 0 0 1 {x} {y} Tm ({escaped(value)}) Tj ET\n"


def page(title, subtitle, sections, number):
    commands = [f"{PURPLE} rg 0 790 595 52 re f\n",
                text(38, 809, "EDUVERSE ACADEMY  /  SAMPLE LEARNING LIBRARY", 11, True, "1 1 1"),
                text(38, 752, title, 23, True), text(38, 729, subtitle, 11, False, MUTED)]
    y = 689
    for heading, paragraphs in sections:
        commands.append(text(38, y, heading, 15, True, PURPLE))
        y -= 25
        for paragraph in paragraphs:
            for line in wrap(paragraph, width=84):
                commands.append(text(38, y, line, 11, False, INK))
                y -= 16
            y -= 9
        y -= 12
    commands.append("0.80 0.79 0.87 RG 38 45 m 557 45 l S\n")
    commands.append(text(38, 28, "Original demonstration material | EDUVERSE Academy", 9, False, MUTED))
    commands.append(text(520, 28, f"Page {number}", 9, False, MUTED))
    return "".join(commands).encode("ascii")


def save(filename, title, subtitle, content):
    streams = [page(title, subtitle, sections, i + 1) for i, sections in enumerate(content)]
    kids = " ".join(f"{5 + i * 2} 0 R" for i in range(len(streams)))
    objects = [b"<< /Type /Catalog /Pages 2 0 R >>",
               f"<< /Type /Pages /Kids [{kids}] /Count {len(streams)} >>".encode(),
               b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
               b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>"]
    for i, stream in enumerate(streams):
        objects.append(f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents {6 + i * 2} 0 R >>".encode())
        objects.append(f"<< /Length {len(stream)} >>\nstream\n".encode() + stream + b"endstream")
    data = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for i, obj in enumerate(objects, 1):
        offsets.append(len(data))
        data.extend(f"{i} 0 obj\n".encode() + obj + b"\nendobj\n")
    xref = len(data)
    data.extend(f"xref\n0 {len(offsets)}\n0000000000 65535 f \n".encode())
    for offset in offsets[1:]:
        data.extend(f"{offset:010d} 00000 n \n".encode())
    data.extend(f"trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode())
    (OUT / filename).write_bytes(data)


save("mathematics-worksheet.pdf", "Algebra practice worksheet", "Mathematics | Foundation practice", [
    [("Instructions", ["Show each step. Substitute your answer into the original equation to check it."]),
     ("A. Solve", ["1. 3x + 7 = 22", "2. 5y - 9 = 16", "3. 4(a - 2) = 20", "4. 2x + 3 = x + 11"]),
     ("B. Apply", ["5. A notebook costs 40 rupees. A shop offers a 15 percent discount. Find the sale price.",
                     "6. The perimeter of a rectangle is 34 cm. Its length is 10 cm. Find its width."])],
    [("Answer guide", ["1. Subtract 7 to get 3x = 15. Divide by 3: x = 5.",
                       "2. Add 9 to get 5y = 25. Divide by 5: y = 5.",
                       "3. Divide by 4: a - 2 = 5. Add 2: a = 7.",
                       "4. Subtract x and then 3: x = 8. Both sides equal 19.",
                       "5. Discount = 0.15 x 40 = 6 rupees. Sale price = 40 - 6 = 34 rupees.",
                       "6. P = 2(length + width). So 17 = 10 + width, giving width = 7 cm."]) ]
])
save("physics-notes.pdf", "Motion study notes", "Physics | Concepts and practice", [
    [("Distance and displacement", ["Distance is the total path length. Displacement is the change in position with direction. A round trip can have nonzero distance and zero displacement."]),
     ("Speed and velocity", ["Average speed = total distance / elapsed time. Average velocity = displacement / elapsed time. Use metres and seconds to obtain m/s."]),
     ("Acceleration", ["Average acceleration = (final velocity - initial velocity) / elapsed time. Its SI unit is m/s^2. For constant acceleration, v = u + at."]),
     ("Worked example", ["A cycle moves from 2 m/s to 8 m/s in 3 s along a straight path. Acceleration = (8 - 2) / 3 = 2 m/s^2."])],
    [("Practice questions", ["1. A walker covers 120 m in 60 s. Find average speed.",
                             "2. A cart changes velocity from 3 m/s to 9 m/s in 2 s. Find average acceleration.",
                             "3. A runner completes one lap and returns to the start. What is the displacement?"]),
     ("Answers", ["1. 120 / 60 = 2 m/s.", "2. (9 - 3) / 2 = 3 m/s^2.",
                   "3. The displacement is zero because the final position equals the initial position."])]
])
save("chemistry-revision.pdf", "Atomic structure revision", "Chemistry | Revision sheet", [
    [("Key particles", ["Protons have positive charge and neutrons have no charge. Both are found in the nucleus. Electrons have negative charge and occupy regions around the nucleus."]),
     ("Atomic and mass numbers", ["Atomic number Z is the number of protons. Mass number A is protons plus neutrons. In a neutral atom, electrons equal protons.",
                               "For a neutral atom with Z = 8 and A = 16, there are 8 protons, 8 neutrons and 8 electrons."]),
     ("Isotopes and ions", ["Isotopes have the same atomic number and different mass numbers. An ion forms when an atom gains or loses electrons. Losing an electron gives a positive ion."])],
    [("Quick revision", ["1. An atom has Z = 11 and A = 23. How many neutrons does it have?",
                          "2. A neutral atom has 17 protons. How many electrons does it have?",
                          "3. An atom loses two electrons. What is its charge relative to the neutral atom?",
                          "4. Are atoms with Z = 6 and mass numbers 12 and 14 isotopes? Explain."]),
     ("Answer guide", ["1. A - Z = 23 - 11 = 12 neutrons.", "2. A neutral atom has 17 electrons.",
                        "3. The ion has a charge of 2+.", "4. Yes. Both have 6 protons and different neutron counts."])]
])
