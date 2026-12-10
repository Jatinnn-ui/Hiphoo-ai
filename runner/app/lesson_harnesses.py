"""Server-owned checks for the first lesson. These files are never sent to the browser."""

HARNESS = {
    "python": (
        "solution.py", "tests.py",
        "import sys\nsys.path.insert(0, '/workspace')\nfrom solution import total\n"
        "cases = [([72,85,90],247),([],0),([-4,7],3),([5],5)]\n"
        "for numbers, expected in cases:\n"
        "    actual = total(numbers)\n"
        "    if actual != expected: print(f'FAIL expected {expected}, got {actual}'); sys.exit(1)\n"
        "print('PASS 4/4')\n",
        ["python", "-I", "-B", "/workspace/tests.py"],
    ),
    "javascript": (
        "solution.js", "tests.js",
        "const {total}=require('/workspace/solution.js');\n"
        "const cases=[[[72,85,90],247],[[],0],[[-4,7],3],[[5],5]];\n"
        "for(const [numbers,expected] of cases){const actual=total(numbers);if(actual!==expected){console.log(`FAIL expected ${expected}, got ${actual}`);process.exit(1)}}\n"
        "console.log('PASS 4/4');\n",
        ["node", "/workspace/tests.js"],
    ),
    "java": (
        "Solution.java", "Main.java",
        "public class Main { public static void main(String[] args) {\n"
        "int[][] inputs={{72,85,90},{},{-4,7},{5}}; int[] expected={247,0,3,5};\n"
        "for(int i=0;i<inputs.length;i++){int actual=Solution.total(inputs[i]);if(actual!=expected[i]){System.out.println(\"FAIL expected \"+expected[i]+\", got \"+actual);System.exit(1);}}\n"
        "System.out.println(\"PASS 4/4\"); }}\n",
        ["sh", "-lc", "javac -d /tmp /workspace/Solution.java /workspace/Main.java && java -cp /tmp Main"],
    ),
    "c": (
        "solution.c", "tests.c",
        "#include <stdio.h>\nint total(const int* numbers, int length);\n"
        "int main(void){int a[]={72,85,90},b[]={-4,7},c[]={5};\n"
        "int actual[]={total(a,3),total(a,0),total(b,2),total(c,1)};int expected[]={247,0,3,5};\n"
        "for(int i=0;i<4;i++){if(actual[i]!=expected[i]){printf(\"FAIL expected %d, got %d\\n\",expected[i],actual[i]);return 1;}}\n"
        "puts(\"PASS 4/4\");return 0;}\n",
        ["sh", "-lc", "gcc /workspace/solution.c /workspace/tests.c -O0 -o /tmp/tests && /tmp/tests"],
    ),
    "cpp": (
        "solution.cpp", "tests.cpp",
        "#include <iostream>\n#include <vector>\nint total(const std::vector<int>& numbers);\n"
        "int main(){std::vector<std::vector<int>> inputs={{72,85,90},{},{-4,7},{5}};int expected[]={247,0,3,5};\n"
        "for(int i=0;i<4;i++){int actual=total(inputs[i]);if(actual!=expected[i]){std::cout<<\"FAIL expected \"<<expected[i]<<\", got \"<<actual<<'\\n';return 1;}}\n"
        "std::cout<<\"PASS 4/4\\n\";}\n",
        ["sh", "-lc", "g++ /workspace/solution.cpp /workspace/tests.cpp -O0 -o /tmp/tests && /tmp/tests"],
    ),
}
