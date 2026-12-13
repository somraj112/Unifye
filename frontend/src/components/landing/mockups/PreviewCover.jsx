// Each row of the photo sheet contains the two covers for one preview.
const positions = {
  hackathon: 'left top',
  concert: 'right top',
  watch: 'left center',
  headphones: 'right center',
  charger: 'left bottom',
  keys: 'right bottom',
};

export default function PreviewCover({ photo }) {
  return (
    <div
      className="aspect-[9/4] w-full bg-[url('/campus-covers.jpg')] bg-size-[200%_300%]"
      style={{ backgroundPosition: positions[photo] }}
    />
  );
}
